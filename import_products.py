import argparse
import os
import json
import pandas as pd
from neo4j import GraphDatabase
from config import DB_CONFIG


def get_db_connection():
    """Establish a connection to the Neo4j database."""
    uri = DB_CONFIG['uri']
    user, password = DB_CONFIG['auth']
    return GraphDatabase.driver(uri, auth=(user, password))

def initialize_counters(session):
    # Create User Counter if it doesn't exist
    session.run("""
        MERGE (uc:UserCounter {name: 'user_counter'})
        ON CREATE SET uc.count = 0
    """)
    
    # Create Product Counter if it doesn't exist
    session.run("""
        MERGE (pc:ProductCounter {name: 'product_counter'})
        ON CREATE SET pc.count = 0
    """)
    
    # Create Order Counter if it doesn't exist
    session.run("""
        MERGE (oc:OrderCounter {name: 'order_counter'})
        ON CREATE SET oc.count = 0
    """)
    
    # Reset product counter to 0 if no products exist
    session.run("""
        MATCH (pc:ProductCounter {name: 'product_counter'})
        MATCH (p:Product)
        WITH pc, count(p) as product_count
        WHERE product_count = 0
        SET pc.count = 0
    """)

    # Reset user counter to 0 if no users exist
    session.run("""
        MATCH (uc:UserCounter {name: 'user_counter'})
        MATCH (u:User)
        WITH uc, count(u) as user_count
        WHERE user_count = 0    
        SET uc.count = 0
    """)

    # Reset order counter to 0 if no purchases exist
    session.run("""
        MATCH (oc:OrderCounter {name: 'order_counter'})
        MATCH (p:Purchased)
        WITH oc, count(p) as purchase_count
        WHERE purchase_count = 0
        SET oc.count = 0
    """)


def get_next_product_id(session):
    result = session.run("""
        MATCH (pc:ProductCounter {name: 'product_counter'})
        SET pc.count = pc.count + 1
        RETURN pc.count as next_id
    """)
    return result.single()["next_id"]

def import_products_from_excel(file_path):
    """Read the Excel file and insert products into the Neo4j database."""
    try:
        df = pd.read_excel(file_path)
    except Exception as e:
        print(f"Error reading Excel file: {e}")
        return

    # Ensure vendor_product_number is treated as a string
    df[df.columns[1]] = df[df.columns[1]].astype(str)

    # Drop rows where vendor_product_number is NaN or empty
    df = df.dropna(subset=[df.columns[1]])
    df = df[df[df.columns[1]].str.strip() != ""]

    category_mappings = {
        "RT": "Room Temperature",
        "4": "Above Zero",
        "-20": "Below Zero"
    }

    with get_db_connection() as driver:
        with driver.session() as session:
            # Initialize counters
            initialize_counters(session)

            # Create category nodes
            for short_name, full_name in category_mappings.items():
                session.run("MERGE (c:Category {name: $category})", {"category": full_name})

            for _, row in df.iterrows():
                product_id = get_next_product_id(session)
                product_name = str(row.iloc[0]) if pd.notna(row.iloc[0]) else "Unknown"
                vendor_product_number = str(row.iloc[1]) if pd.notna(row.iloc[1]) else "Unknown"
                storage_temp = str(row.iloc[2]) if pd.notna(row.iloc[2]) else "Unknown"
                shipping_condition = str(row.iloc[3]) if pd.notna(row.iloc[3]) else "Unknown"
                price = str(row.iloc[4]) if pd.notna(row.iloc[4]) else "0.0"

                # Create or update product node with product_id
                # TODO: update description and image_url
                session.run(
                    """
                    MERGE (p:Product {product_id: $product_id})
                    SET p.name = $name,
                        p.price = $price,
                        p.size = "default",
                        p.storage_temp = $storage_temp,
                        p.shipping_condition = $shipping_condition,
                        p.vendor_product_number = $vendor_product_number,
                        p.rating = 0,
                        p.description = "",
                        p.image_url = "",
                        p.total_sold = 0
                    """,
                    {
                        "product_id": product_id,
                        "name": product_name,
                        "price": price,
                        "storage_temp": storage_temp,
                        "shipping_condition": shipping_condition,
                        "vendor_product_number": vendor_product_number
                    }
                )

                # Create category relationships based on storage_temp
                for short_name, full_name in category_mappings.items():
                    if short_name in storage_temp:
                        session.run(
                            """
                            MATCH (c:Category {name: $category})
                            MATCH (p:Product {product_id: $product_id})
                            MERGE (p)-[:BELONGS_TO]->(c)
                            """,
                            {"category": full_name, "product_id": product_id}
                        )

    print("Product data imported successfully.")

def import_products_from_dir(path):
    """Read the directory and insert products into the Neo4j database."""
    for dir in os.listdir(path):
        if dir == '.DS_Store':
                continue 
        category = dir
        with get_db_connection() as driver:
            with driver.session() as session:
                session.run("MERGE (c:Category {name: $category})", {"category": category})
        subdir_path=  os.path.join(path, dir)
        if os.path.isdir(subdir_path):
            for file in os.listdir(subdir_path):
                if file.endswith('.json'):
                    file_path = os.path.join(subdir_path, file)
                    with open(file_path, 'r', encoding='utf-8') as f:
                        content = json.load(f)
                        print(content.keys())
                        with get_db_connection() as driver:
                            with driver.session() as session:
                                initialize_counters(session)
                                product_id = get_next_product_id(session)
                                # print([f"{entry[0]} ({entry[1]})" for entry in content["kit_includes"]])
                                session.run(
                                    """
                                    MERGE (p:Product {product_id: $product_id})
                                    SET p.name = $name,
                                        p.price = $price,
                                        p.size = "default",
                                        p.storage_temp = "",
                                        p.shipping_condition = "",
                                        p.vendor_product_number = $vendor_product_number,
                                        p.rating = 0,
                                        p.description = $desc,
                                        p.image_urls = $img_urls,
                                        p.kit_includes = $kit,
                                        p.images = $imgs,
                                        p.total_sold = 0
                                    """,
                                    {
                                        "product_id": product_id,
                                        "name": content["product_name"],
                                        "price": float(content["price"].replace("$", "")),
                                        "desc":content["description"],
                                        "kit": json.dumps(content["kit_includes"]),
                                        "imgs": json.dumps(content["images"]),
                                        "img_urls": content["image_urls"],
                                        "vendor_product_number": content["catalog_number"]
                                    }
                                )
                                session.run(
                                        """
                                        MATCH (c:Category {name: $category})
                                        MATCH (p:Product {product_id: $product_id})
                                        MERGE (p)-[:BELONGS_TO]->(c)
                                        """,
                                        {"category": category, "product_id": product_id}
                                    )
    print("Product data imported successfully.")
    

if __name__ == "__main__":

    doc = """ Import Data
    -f, --file              Excel File to be imported
    -d, --directory         Directory with data dumps
    """

    parser = argparse.ArgumentParser(description = doc, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('-f', '--file',type=str, help="Excel File to be imported")
    parser.add_argument('-d', '--dir',type=str, help="Directory with data dumps")
    args = parser.parse_args()
    # file_path = "invent2025_formatted.xlsx"  # Ensure the file is in the correct directory
    if args.file:
        import_products_from_excel(args.file)
    elif args.dir:
        import_products_from_dir(args.dir)
    else:
        print("No parameter passed!! \n",
              doc)
