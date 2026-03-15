import requests
import time
import shopify
import os
from neo4j import GraphDatabase
from config import DB_CONFIG

URI = DB_CONFIG['uri']
AUTH = DB_CONFIG['auth']
driver = GraphDatabase.driver(URI, auth=AUTH)
# Configuration
SHOPIFY_CONFIG = {
    'shop_name': 'y1gsky-fu',
    'access_token': os.getenv('SHOPIFY_ACCESS_TOKEN', ''),
    'STOREFRONT_ACCESS_TOKEN': os.getenv('SHOPIFY_STOREFRONT_ACCESS_TOKEN', ''),
}

FLASK_API_URL = 'http://localhost:5005/api/shopify/products'

# Init Shopify API session
shop_url = f"{SHOPIFY_CONFIG['shop_name']}.myshopify.com"
api_version = '2025-04'
session = shopify.Session(shop_url, api_version)
session.token = SHOPIFY_CONFIG['access_token']
shopify.ShopifyResource.activate_session(session)

def sync_products():
    try:
        print("🔄 Fetching products from Flask API...")
        response = requests.get(FLASK_API_URL, timeout=10)
        response.raise_for_status()
        products = response.json()

        for product in products:
            product_data = product['shopify_product']
            product_title = product_data['title']

            # Try to find existing product on Shopify by title
            existing_products = shopify.Product.find(title=product_title)
            if existing_products:
                new_product = existing_products[0]
                print(f"✏️ Updating existing product: {product_title}")
            else:
                new_product = shopify.Product()
                print(f"➕ Creating new product: {product_title}")
            
            new_product.product_id = product_data['product_id']
            new_product.title = product_data['title']
            new_product.body_html = product_data.get('body_html', '')
            new_product.product_type = product_data.get('product_type', 'General')
            new_product.vendor = product_data.get('vendor', 'Med Store')
            # Variants
            variants_data = []
            for variant in product_data.get('variants', []):
                v = shopify.Variant()
                v.price = str(variant.get("price", "0.00"))
                v.sku = variant.get("sku", "")
                v.title = variant.get("title", "Default Variant")
                v.inventory_quantity = int(variant.get("stock", 10))  # Use a default of 10 instead of 0
                v.inventory_management = "shopify"
                v.inventory_policy = "continue"  # Optional: allows checkout even if stock hits 0
                variants_data.append(v)

            new_product.variants = variants_data
            # Images
            new_product.images = [
                shopify.Image({"src": img["src"]}) for img in product_data.get('images', [])
            ]

            # Save to Shopify
            if new_product.save():
                if new_product.variants and len(new_product.variants) > 0:
                    variant_id = new_product.variants[0].id  # Assuming one variant per product
                    neo4j_id = product_data['product_id']
                    print(variant_id,neo4j_id)
                    # Save mapping to Neo4j
                    with driver.session() as session:
                        session.run("""
                            MATCH (p:Product {product_id: $neo4j_id})
                            SET p.shopify_variant_id = $variant_id
                        """, neo4j_id=neo4j_id, variant_id=variant_id)
                print(f"✅ Synced: {new_product.title} (ID: {new_product.id})")
            else:
                print(f"❌ Failed: {new_product.title}")
                print(new_product.errors.full_messages())

            time.sleep(0.5)  # Respect rate limit

        print("🎉 All products synced!")

    except Exception as e:
        print(f"⚠️ Sync failed: {str(e)}")
    finally:
        shopify.ShopifyResource.clear_session()

if __name__ == "__main__":
    sync_products()
