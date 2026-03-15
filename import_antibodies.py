import pandas as pd
from neo4j import GraphDatabase
from config import DB_CONFIG

PLACEHOLDER_IMAGE = "https://via.placeholder.com/150"
PLACEHOLDER_DESCRIPTION = "Description coming soon."
CATEGORY_NAME = "Antibodies"
EXCEL_FILE = "invent2026_formatted.xlsx"


def get_db_connection():
    uri = DB_CONFIG['uri']
    user, password = DB_CONFIG['auth']
    return GraphDatabase.driver(uri, auth=(user, password))


def get_next_product_id(session):
    result = session.run("""
        MATCH (pc:ProductCounter {name: 'product_counter'})
        SET pc.count = pc.count + 1
        RETURN pc.count as next_id
    """)
    return result.single()["next_id"]


def ensure_antibodies_category(session):
    session.run("MERGE (c:Category {name: $category})", {"category": CATEGORY_NAME})


def initialize_counters(session):
    session.run("""
        MERGE (pc:ProductCounter {name: 'product_counter'})
        ON CREATE SET pc.count = 0
    """)


def clear_existing_antibodies_products(session):
    # Remove previously imported antibodies products so stale malformed rows
    # cannot keep breaking frontend JSON.parse calls.
    session.run("""
        MATCH (p:Product)-[:BELONGS_TO]->(:Category {name: $category})
        DETACH DELETE p
    """, {"category": CATEGORY_NAME})


def normalize_image_urls(raw_value):
    if raw_value is None or (isinstance(raw_value, float) and pd.isna(raw_value)):
        return []
    raw = str(raw_value).strip()
    if not raw:
        return []
    # Support comma/semicolon/newline separated URL values from Excel.
    parts = []
    for chunk in raw.replace("\n", ",").replace(";", ",").split(","):
        val = chunk.strip()
        if val:
            parts.append(val)
    return parts


def import_antibodies_products():
    import json
    df = pd.read_excel(EXCEL_FILE)
    # Ensure catalog_number is treated as string
    df['catalog_number'] = df['catalog_number'].astype(str)
    # Drop rows where catalog_number is NaN or empty
    df = df.dropna(subset=['catalog_number'])
    df = df[df['catalog_number'].str.strip() != ""]
    import uuid
    imported_count = 0
    clear_existing = True
    with get_db_connection() as driver:
        with driver.session(database="test4") as session:
            initialize_counters(session)
            if clear_existing:
                clear_existing_antibodies_products(session)
            session.run("MERGE (c:Category {name: $category})", {"category": CATEGORY_NAME})
            for _, row in df.iterrows():
                product_id = get_next_product_id(session)
                element_id = f"Antibodies:{uuid.uuid4()}:{product_id}"
                name = str(row['product_name']) if pd.notna(row['product_name']) else "Unknown"
                vendor_product_number = str(row['catalog_number']) if pd.notna(row['catalog_number']) else "Unknown"
                # Handle price and size matching
                price = row['price'] if 'price' in row else "0.0"
                size = row['Size'] if 'Size' in row else ""
                price_list = []
                size_list = []
                if pd.notna(price) and pd.notna(size):
                    price_items = [item.strip() for item in str(price).split(';')]
                    size_items = [item.strip() for item in str(size).split(';')]
                    if len(price_items) == len(size_items):
                        price_list = price_items
                        size_list = size_items
                price_str = json.dumps(price_list) if price_list else str(price)
                size_str = json.dumps(size_list) if size_list else "default"
                description = PLACEHOLDER_DESCRIPTION
                if 'Background' in row and pd.notna(row['Background']):
                    description = str(row['Background'])
                elif 'Function' in row and pd.notna(row['Function']):
                    description = str(row['Function'])
                image_urls = normalize_image_urls(row['image_urls']) if 'image_urls' in row else []

                # Frontend expects p.images to be a JSON string array like:
                # [{"base64": "..."}]
                if image_urls:
                    images = [{"base64": url} for url in image_urls]
                else:
                    images = [{"base64": PLACEHOLDER_IMAGE}]
                kit_includes = []
                rating = 0
                shipping_condition = "Room Temperature"  # Placeholder
                storage_temp = str(row['Storage']) if 'Storage' in row and pd.notna(row['Storage']) else "Unknown"
                total_sold = 0
                session.run(
                    """
                    MERGE (p:Product {product_id: $product_id})
                    SET p.elementId = $element_id,
                        p.id = $product_id,
                        p.name = $name,
                        p.vendor_product_number = $vendor_product_number,
                        p.price = $price,
                        p.size = $size,
                        p.description = $description,
                        p.image_urls = $image_urls,
                        p.images = $images,
                        p.kit_includes = $kit_includes,
                        p.rating = $rating,
                        p.shipping_condition = $shipping_condition,
                        p.storage_temp = $storage_temp,
                        p.total_sold = $total_sold
                    """,
                    {
                        "element_id": element_id,
                        "product_id": product_id,
                        "name": name,
                        "vendor_product_number": vendor_product_number,
                        "price": price_str,
                        "size": size_str,
                        "description": description,
                        "image_urls": image_urls,
                        "images": json.dumps(images),
                        "kit_includes": kit_includes,
                        "rating": rating,
                        "shipping_condition": shipping_condition,
                        "storage_temp": storage_temp,
                        "total_sold": total_sold
                    }
                )
                session.run(
                    """
                    MATCH (c:Category {name: $category})
                    MATCH (p:Product {product_id: $product_id})
                    MERGE (p)-[:BELONGS_TO]->(c)
                    """,
                    {"category": CATEGORY_NAME, "product_id": product_id}
                )
                imported_count += 1
                print(f"Imported product {imported_count}: {name}")
    print(f"Antibodies products imported successfully. Total imported: {imported_count}")

if __name__ == "__main__":
    import_antibodies_products()
