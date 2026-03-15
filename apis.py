from distributed.utils_test import security
from flask import Flask, request, jsonify
from flask_cors import CORS
from neo4j import GraphDatabase
from datetime import datetime
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required
from config import DB_CONFIG
import os
import secrets
# import shopify_sync
# import shopify

app = Flask(__name__, static_folder="react-build", static_url_path="/", template_folder="react-build")
app.secret_key = secrets.token_hex(32)
CORS(app)
# Shopify Configuration
SHOPIFY_CONFIG = {
    'shop_name': 'y1gsky-fu',
    'access_token': os.getenv('SHOPIFY_ACCESS_TOKEN', ''),
    'STOREFRONT_ACCESS_TOKEN': os.getenv('SHOPIFY_STOREFRONT_ACCESS_TOKEN', ''),
}

URI = DB_CONFIG['uri']
AUTH = DB_CONFIG['auth']
driver = GraphDatabase.driver(URI, auth=AUTH)

# Add this after creating the driver
try:
    driver.verify_connectivity()
    print("Successfully connected to Neo4j database")
except Exception as e:
    print(f"Failed to connect to Neo4j: {str(e)}")

# Flask-Login setup
login_manager = LoginManager()
login_manager.init_app(app)

class User(UserMixin):
    def __init__(self, user_id, email, password):
        self.id = user_id
        self.email = email
        self.password = password
        self.street_address = ""
        self.state = ""
        self.country = ""
        self.cart = {}
        self.purchased_products = {}

@login_manager.user_loader
def load_user(user_id):
    with driver.session() as session:
        result = session.run(
            "MATCH (u:User) WHERE u.user_id = $user_id RETURN u",
            user_id=user_id
        )
        user_data = result.single()
        if user_data:
            user = user_data['u']
            return User(user['user_id'], user['email'], user['password'])
    return None

#serve frontend app
@app.errorhandler(404)  
def not_found(e):   
    return app.send_static_file('index.html')
    
@app.route("/")
def app_main():
    return app.send_static_file('index.html')


# Register a new user
# Input: email and password
# Output: Message and user_id if successful, otherwise error message
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        print("Received registration data:", data)
        
        if not data:
            return jsonify({'error': 'No data received'}), 400
            
        email = data.get('email')
        password = data.get('password')
        name = data.get('name')
        security_question = data.get("securityQuestion")
        security_answer = data.get("securityAnswer")

        print(f"Processing registration for: email={email}, name={name}")
        print("Security Question:", data.get("securityQuestion"))
        print("Hashed Security Answer:", data.get("securityAnswer"))
        if not all([email, password, name, security_question, security_answer]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        with driver.session() as session:
            # Check if user exists
            result = session.run(
                "MATCH (u:User {email: $email}) RETURN u",
                email=email
            )
            if result.single():
                return jsonify({'error': 'E-mail already exists'}), 400
            
            # Get next user_id from counter and create user in a single transaction
            result = session.run("""
                MATCH (uc:UserCounter {name: 'user_counter'})
                WITH uc
                SET uc.count = uc.count + 1
                WITH uc.count as next_id
                CREATE (u:User {
                    user_id: next_id,
                    name: $name,
                    email: $email,
                    password: $password,
                    street_address: '',
                    state: '',
                    country: '',
                    cart: null,
                    purchased_products: null,
                    security_question: $security_question,
                    security_answer: $security_answer
                })
                RETURN next_id
            """, email=email, password=password, name=name, security_question=security_question, security_answer=security_answer)
            
            user_id = result.single()['next_id']
            user = User(user_id, email, password)
            login_user(user)
            return jsonify({'message': 'Registration successful', 'user_id': user_id}), 200
            
    except Exception as e:
        print(f"Registration error: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

# Login a user
# Input: email and password
# Output: Message and user_id if successful, otherwise error message
@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'error': 'Missing required fields'}), 400
        
        with driver.session() as session:
            result = session.run(
                """
                MATCH (u:User)
                WHERE u.email = $email AND u.password = $password
                RETURN u
                """,
                email=email,
                password=password
            )
            user_data = result.single()
            
            if user_data:
                user = user_data['u']
                user_obj = User(
                    user['user_id'],
                    user['email'],
                    user['password']
                )
                login_user(user_obj)
                return jsonify({
                    'message': 'Login successful',
                    'user_id': user['user_id'],
                    'name': user['name'],
                }), 200
            
            return jsonify({'error': 'Invalid e-mail or password'}), 401
            
    except Exception as e:
        print(f"Login error: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@app.route('/api/logout')
@login_required
def logout():
    try:
        logout_user()
        return jsonify({'message': 'Logout successful'}), 200
    except Exception as e:
        print(f"Logout error: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@app.route("/forgot_password", methods=["POST"])
def forgot_password():
    data = request.get_json()

    email = data.get("email")
    question = data.get("securityQuestion")
    hashed_answer = data.get("securityAnswer")
    new_password = data.get("newPassword")

    if not (email and question and hashed_answer and new_password):
        return jsonify({"message": "Missing fields"}), 400

    with driver.session() as session:
        # Get user data
        result = session.run(
            """
            MATCH (u:User {email: $email})
            RETURN u.security_question AS question, u.security_answer AS answer
            """,
            email=email,
        )
        record = result.single()

        if not record:
            return jsonify({"message": "User not found"}), 404

        if record["question"] != question:
            return jsonify({"message": "Incorrect security question"}), 401

        if record["answer"] != hashed_answer:
            return jsonify({"message": "Incorrect security answer"}), 401

        # Update password
        session.run(
            """
            MATCH (u:User {email: $email})
            SET u.password = $password
            """,
            email=email,
            password=new_password,
        )

    return jsonify({"message": "Password updated successfully"}), 200

# Function to run Cypher queries
# Input: query and params
# Output: data
def run_query(query, params={}):
    with driver.session(database="test4") as session:
        return session.run(query, params).data()

# # Create a user
# @app.route("/user/create", methods=["POST"])
# def create_user():
#     data = request.json
#     name = data.get("name")
#     email = data.get("email")
#     organization_name = data.get("organization_name")
#     # if not name or not email or not organization_name:
#     # return jsonify({"error": "Username, email, and organization_name are required"}), 400
#     if not name:
#         return jsonify({"error": "Username is required"}), 400

#     query = """ 
#     MERGE (u:User {name: $name}) 
#     SET u.email = $email, u.organization_name = $organization_name 
#     """

#     run_query(query, {"name": name, "email": email, "organization_name": organization_name})
#     return jsonify({"message": "User created successfully"})


# # Retrieve user object
# @app.route("/user", methods=["GET"])
# def get_user():
#     name = request.args.get("name")
#     if not name:
#         return jsonify({"error": "Name is required"}), 400

#     query = """
#     MATCH (u:User {name: $name})
#     RETURN u.email AS email, u.organization_name AS organization_name
#     """
#     user = run_query(query, {"name": name})
#     return jsonify(user[0] if user else {"error": "User not found"})


# Get all products
# Input: None
# Output: List of products
@app.route("/products", methods=["GET"])
def get_all_products():
    query = """
    MATCH (p:Product)
    RETURN p.name AS name, p.price AS price, p.product_id AS product_id, 
           p.total_sold AS total_sold, p.rating AS rating, p.images AS images, p.high_r AS high_r
    """
    products = run_query(query)
    return jsonify(products)


# Get products by category
# Input: category name
# Output: List of products
from flask import request, jsonify

@app.route("/products/category", methods=["GET"])
def get_products():
    category = request.args.get("name", "").strip()
    search_term = request.args.get("searchTerm", "").strip().lower()
    is_antibodies_category = category.lower() == "antibodies"

    page_raw = request.args.get("page", "").strip()
    limit_raw = request.args.get("limit", "").strip()
    page = int(page_raw) if page_raw.isdigit() and int(page_raw) > 0 else 1
    limit = int(limit_raw) if limit_raw.isdigit() and int(limit_raw) > 0 else 50

    # Only searchTerm (no category)
    if not category and search_term:
        query = """
            MATCH (p:Product)
            WHERE toLower(p.name) CONTAINS $searchTerm
            RETURN p.name AS name, p.price AS price, p.rating AS rating, 
                   p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
        """
        products = run_query(query, {"searchTerm": search_term})
        return jsonify(products)

    # Only category (no searchTerm)
    if category and not search_term:
        if category == "All":
            query = """
                MATCH (p:Product)
                RETURN p.name AS name, p.price AS price, p.rating AS rating, 
                       p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
            """
            products = run_query(query)
            return jsonify(products)
        else:
            if is_antibodies_category:
                count_query = """
                    MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                    RETURN count(p) AS total_count
                """
                total_count_result = run_query(count_query, {"category": category})
                total_count = total_count_result[0]["total_count"] if total_count_result else 0
                total_pages = max(1, (total_count + limit - 1) // limit)
                page = min(page, total_pages)
                skip = (page - 1) * limit

                query = """
                    MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                    RETURN p.name AS name, p.price AS price, p.rating AS rating,
                           p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
                    ORDER BY p.product_id
                    SKIP $skip
                    LIMIT $limit
                """
                products = run_query(query, {"category": category, "skip": skip, "limit": limit})
                return jsonify({
                    "products": products,
                    "total_count": total_count,
                    "total_pages": total_pages,
                    "current_page": page,
                    "page_size": limit,
                })

            query = """
                MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                RETURN p.name AS name, p.price AS price, p.rating AS rating, 
                       p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
            """
            products = run_query(query, {"category": category})
            return jsonify(products)

    # Both category and searchTerm
    if category and search_term:
        if category == "All":
            query = """
                MATCH (p:Product)
                WHERE toLower(p.name) CONTAINS $searchTerm
                RETURN p.name AS name, p.price AS price, p.rating AS rating, 
                       p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
            """
            products = run_query(query, {"searchTerm": search_term})
            return jsonify(products)
        else:
            if is_antibodies_category:
                count_query = """
                    MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                    WHERE toLower(p.name) CONTAINS $searchTerm
                    RETURN count(p) AS total_count
                """
                total_count_result = run_query(count_query, {"category": category, "searchTerm": search_term})
                total_count = total_count_result[0]["total_count"] if total_count_result else 0
                total_pages = max(1, (total_count + limit - 1) // limit)
                page = min(page, total_pages)
                skip = (page - 1) * limit

                query = """
                    MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                    WHERE toLower(p.name) CONTAINS $searchTerm
                    RETURN p.name AS name, p.price AS price, p.rating AS rating,
                           p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
                    ORDER BY p.product_id
                    SKIP $skip
                    LIMIT $limit
                """
                products = run_query(
                    query,
                    {"category": category, "searchTerm": search_term, "skip": skip, "limit": limit},
                )
                return jsonify({
                    "products": products,
                    "total_count": total_count,
                    "total_pages": total_pages,
                    "current_page": page,
                    "page_size": limit,
                })

            query = """
                MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                WHERE toLower(p.name) CONTAINS $searchTerm
                RETURN p.name AS name, p.price AS price, p.rating AS rating, 
                       p.product_id AS product_id, p.total_sold AS total_sold, p.images AS images
            """
            products = run_query(query, {"category": category, "searchTerm": search_term})
            return jsonify(products)

    return jsonify({"error": "Please provide either a category, a search term, or both."}), 400



# Get product details
@app.route("/product/details", methods=["GET"])
def get_product_details():
    product_id = int(request.args.get("product_id"))

    query = """
    MATCH (p:Product)-[:BELONGS_TO]->(c:Category) 
    WHERE p.product_id = $product_id 
    RETURN c.name AS category_name, p.name AS name, p.price AS price, 
           p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
           p.vendor_product_number AS vendor_product_number, p.rating AS rating,
           p.product_id AS product_id, p.total_sold AS total_sold,
           p.description AS description, p.images AS images, p.kit_includes AS kit_includes,
           CASE 
             WHEN p.size IS NULL OR trim(toString(p.size)) = "" THEN "default"
             ELSE p.size
           END AS size,
           p.high_r AS high_r
    """

    product = run_query(query, {"product_id": product_id})
    # print(product)
    return jsonify(product[0] if product else {"error": "Product not found"})


# Add a product to browsing history
# Input: user_id and product_id
# Output: Message if successful, otherwise error message
@app.route("/browse/create", methods=["POST"])
def create_browsed():
    data = request.json
    # print("browsed history created:", data)
    user_id = data.get("user_id")
    product_id = data.get("product_id")
    if not user_id or not product_id:
        return jsonify({"error": "User ID and product ID are required"}), 400
    
    current_timestamp = datetime.utcnow().isoformat()

    query = """
    MERGE (b:Browsed {user_id: $user_id, product_id: $product_id})
    ON CREATE SET b.number_of_clickings = 1, b.clicking_timestamps = [$timestamp]
    ON MATCH SET b.number_of_clickings = b.number_of_clickings + 1,
                  b.clicking_timestamps = b.clicking_timestamps + [$timestamp]
    """

    run_query(query, {"user_id": user_id, "product_id": product_id, "timestamp": current_timestamp})
    return jsonify({"message": "Browsing record created successfully"})


# Get browsed products (limit = 10, descending based on num of clickings)
# Recommendation based on number of clickings of the user
# If the user has less than 10 browsed products, get random products excluding already selected ones
# Input: user_id
# Output: List of browsed products
@app.route("/browse", methods=["GET"])
def get_browsed_products():
    user_id = int(request.args.get("user_id"))
    #print(f"Received request for user_id: {user_id}")  # Debug log
    if not user_id:
        return jsonify({"error": "User ID is required"}), 400
    
    # First, get the actual browsing history of the user
    query = """
    MATCH (b:Browsed {user_id: $user_id})
    MATCH (p:Product {product_id: b.product_id})
    RETURN p.name AS name, p.price AS price, p.product_id AS product_id, 
    p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
    p.vendor_product_number AS vendor_product_number, p.rating AS rating,
    p.description AS description, p.images AS images,
    p.total_sold AS total_sold, b.number_of_clickings AS click_count
    ORDER BY click_count DESC
    """
    # print(f"Executing query with user_id: {user_id}")  # Debug log
    browsed_products = run_query(query, {"user_id": user_id})
    #print(f"Query result: {browsed_products}")  # Debug log

    return jsonify(browsed_products)


@app.route("/recommendations", methods=["GET"])
def get_recommendations():
    user_id = int(request.args.get("user_id"))  # Convert to integer
    # print(f"Received request for user_id: {user_id}")  # Debug log

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    # First, get the actual browsing history of the user
    query = """
    MATCH (b:Browsed {user_id: $user_id})
    MATCH (p:Product {product_id: b.product_id})
    RETURN p.name AS name, p.price AS price, p.product_id AS product_id, 
    p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
    p.vendor_product_number AS vendor_product_number, p.rating AS rating,
    p.description AS description, p.images AS images,
    p.total_sold AS total_sold, b.number_of_clickings AS click_count
    ORDER BY click_count DESC
    LIMIT 10
    """
    # print(f"Executing query with user_id: {user_id}")  # Debug log
    browsed_products = run_query(query, {"user_id": user_id})
    # print(f"Query result: {browsed_products}")  # Debug log
    product_ids = {product["product_id"] for product in browsed_products}

    # print(f"Found {len(browsed_products)} browsed products")  # Debug print

    # If fewer than 10 items, get random products excluding already selected ones
    if len(browsed_products) < 10:
        needed_count = 10 - len(browsed_products)
        random_query = """
        MATCH (p:Product)
        WHERE NOT p.product_id IN $excluded_ids
        RETURN p.name AS name, p.price AS price, p.product_id AS product_id,
        p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
        p.vendor_product_number AS vendor_product_number, p.rating AS rating,
        p.description AS description, p.images AS images,
        p.total_sold AS total_sold
        ORDER BY rand()
        LIMIT $needed_count;
        """
        random_products = run_query(random_query, {"excluded_ids": list(product_ids), "needed_count": needed_count})

        # Add the randomly-selected products to the list
        for product in random_products:
            product["click_count"] = 0  # Since these weren't browsed, set clicks to 0
            browsed_products.append(product)
        # print(f"Added {len(random_products)} random products to the browsed products list") # Debug print

    return jsonify(browsed_products)

# Add a product to the user's cart
# Input: user_id and product_id
# Output: Message if successful, otherwise error message
@app.route("/cart/add", methods=["POST"])
def add_to_cart():
    data = request.json
    #print(data)
    user_id = int(data.get("user_id"))
    product_id = int(data.get("product_id"))
    quantity = int(data.get("quantity", 1))
    selected_size = data.get("selected_size")
    if isinstance(selected_size, str):
        selected_size = selected_size.strip() or None
    unit_price_raw = data.get("unit_price")
    unit_price = None
    if unit_price_raw is not None and str(unit_price_raw).strip() != "":
        try:
            unit_price = float(unit_price_raw)
        except (TypeError, ValueError):
            unit_price = None
    
    if not user_id or not product_id:
        return jsonify({"error": "User ID and product ID are required"}), 400

    # Add product to cart if it doesn't exist, or increment quantity by 1
    # Then create the IN_THE_CART relationship if it doesn't exist before
    query = """
    MATCH (u:User {user_id: $user_id})
    MATCH (p:Product {product_id: $product_id})
    MERGE (c:Cart {user_id: $user_id, product_id: $product_id})
    ON CREATE SET c.quantity = $quantity,
                  c.selected_size = $selected_size,
                  c.unit_price = $unit_price,
                  c.add_timestamps = [timestamp()]
    ON MATCH SET c.quantity = c.quantity + $quantity,
                  c.selected_size = CASE
                    WHEN $selected_size IS NULL OR trim($selected_size) = "" THEN c.selected_size
                    ELSE $selected_size
                  END,
                  c.unit_price = CASE
                    WHEN $unit_price IS NULL THEN c.unit_price
                    ELSE $unit_price
                  END,
                  c.add_timestamps = c.add_timestamps + [timestamp()]
    MERGE (u)-[:IN_THE_CART]->(p)
    """
    run_query(
        query,
        {
            "user_id": user_id,
            "product_id": product_id,
            "quantity": quantity,
            "selected_size": selected_size,
            "unit_price": unit_price,
        },
    )
    return jsonify({"message": "Product " + str(product_id) + " added to User " + str(user_id) + "'s cart with Quantity " + str(quantity)})


@app.route("/cart/update_variant", methods=["POST"])
def update_cart_variant():
    data = request.json
    user_id = int(data.get("user_id"))
    product_id = int(data.get("product_id"))
    selected_size = data.get("selected_size")
    if isinstance(selected_size, str):
        selected_size = selected_size.strip()
    unit_price_raw = data.get("unit_price")

    if not user_id or not product_id:
        return jsonify({"error": "User ID and product ID are required"}), 400
    if not selected_size:
        return jsonify({"error": "Selected size is required"}), 400
    if unit_price_raw is None or str(unit_price_raw).strip() == "":
        return jsonify({"error": "Unit price is required"}), 400

    try:
        unit_price = float(unit_price_raw)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid unit price"}), 400

    query = """
    MATCH (c:Cart {user_id: $user_id, product_id: $product_id})
    SET c.selected_size = $selected_size,
        c.unit_price = $unit_price
    """
    run_query(
        query,
        {
            "user_id": user_id,
            "product_id": product_id,
            "selected_size": selected_size,
            "unit_price": unit_price,
        },
    )
    return jsonify({"message": "Cart variant updated successfully"})

# Get all products' information in user's cart
# Order the products by the time they are added to the cart
# Input: user_id
# Output: List of products in cart
@app.route("/cart/view", methods=["GET"])
def get_cart():
    user_id = int(request.args.get("user_id"))
    if not user_id:
        return jsonify({"error": "User ID is required"}), 400
    
    # Get all products' information in cart by user_id 
    # Order the products by the time they are added to the cart
    query = """
    MATCH (c:Cart {user_id: $user_id})
    MATCH (p:Product {product_id: c.product_id})
    RETURN p.name AS name, p.price AS price, p.product_id AS product_id,
    p.size AS size_options,
    p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
    p.vendor_product_number AS vendor_product_number, p.rating AS rating,
    p.description AS description, p.images AS images,
    p.total_sold AS total_sold, c.quantity AS quantity, c.add_timestamps AS add_time,
    c.selected_size AS selected_size, c.unit_price AS unit_price
    ORDER BY add_time DESC
    """
    cart_items = run_query(query, {"user_id": user_id})
    #print(cart_items) # Debug log
    return jsonify(cart_items)

# Remove a product from user's cart
# Input: user_id and product_id
# Output: Message if successful, otherwise error message
@app.route("/cart/remove", methods=["POST"])
def remove_from_cart():
    data = request.json
    # print(data)
    user_id = int(data.get("user_id"))
    product_id = int(data.get("product_id"))
    if not user_id or not product_id:
        return jsonify({"error": "User ID and product ID are required"}), 400
    
    # Remove the product from cart and the IN_THE_CART relationship
    query = """
    MATCH (u:User {user_id: $user_id})-[r:IN_THE_CART]->(p:Product {product_id: $product_id})
    DELETE r
    WITH u
    MATCH (c:Cart {user_id: $user_id, product_id: $product_id})
    DELETE c
    """
    run_query(query, {"user_id": user_id, "product_id": product_id})
    return jsonify({"message": "Product " + str(product_id) + " removed from User " + str(user_id) + "'s cart"})

# TODO: reset user password if forgotten

# TODO: function to Sort Best Sellers based on total purchases across all users.
# Checkout the cart
# Input: user_id
# Output: Message if successful, otherwise error message
@app.route("/checkout", methods=["POST"])
def checkout():
    try:
        data = request.json
        user_id = int(data.get("user_id"))
        if not user_id:
            return jsonify({"error": "User ID is required"}), 400
        
        with driver.session() as session:
            # Get all products' information in the user's cart
            result = session.run("""
                MATCH (c:Cart {user_id: $user_id})
                MATCH (p:Product {product_id: c.product_id})
                RETURN c.product_id AS product_id, c.quantity AS quantity,
                       c.selected_size AS selected_size, c.unit_price AS unit_price
            """, user_id=user_id)
            cart_items = result.data()
            
            if not cart_items:
                return jsonify({"error": "Cart is empty. Cannot checkout."}), 400

            # Get the next order_id from counter
            result = session.run("""
                MATCH (oc:OrderCounter {name: 'order_counter'})
                WITH oc
                SET oc.count = oc.count + 1
                RETURN oc.count as next_order_id
            """)
            order_id = result.single()['next_order_id']

            # For each product in the cart
            for item in cart_items:
                product_id = item['product_id']
                quantity = item['quantity']
                selected_size = item.get('selected_size')
                unit_price = item.get('unit_price')

                # Create Purchased node with order_id
                session.run("""
                    MATCH (u:User {user_id: $user_id})
                    MATCH (p:Product {product_id: $product_id})
                    CREATE (purchased:Purchased {
                        order_id: $order_id,
                        user_id: $user_id,
                        product_id: $product_id,
                        quantity: $quantity,
                        selected_size: $selected_size,
                        unit_price: $unit_price,
                        purchased_timestamp: timestamp()
                    })
                """,
                user_id=user_id,
                product_id=product_id,
                quantity=quantity,
                selected_size=selected_size,
                unit_price=unit_price,
                order_id=order_id)

                # Update Product's total_sold
                session.run("""
                    MATCH (p:Product {product_id: $product_id})
                    SET p.total_sold = p.total_sold + $quantity
                """, product_id=product_id, quantity=quantity)

                # Remove the IN_THE_CART relationship
                session.run("""
                    MATCH (u:User {user_id: $user_id})-[r:IN_THE_CART]->(p:Product {product_id: $product_id})
                    DELETE r
                """, user_id=user_id, product_id=product_id)

                # Delete the product from the user's cart
                session.run("""
                    MATCH (c:Cart {user_id: $user_id, product_id: $product_id})
                    DELETE c
                """, user_id=user_id, product_id=product_id)

            return jsonify({
                "message": "Checkout successful",
                "order_id": order_id
            }), 200

    except Exception as e:
        print(f"Checkout error: {str(e)}")
        return jsonify({"error": f"Server error: {str(e)}"}), 500

# Get Best Sellers based on top 10 total_sold products across all users
# If the database has less than 10 best sellers, get random products excluding already selected ones
# Input: None
# Output: List of products
@app.route("/best_sellers", methods=["GET"])
def get_best_sellers():
    # First, get the top 10 products with the highest total_sold that is not zero
    query = """
    MATCH (p:Product)
    WHERE p.total_sold > 0
    RETURN p.name AS name, p.price AS price, p.product_id AS product_id, 
    p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
    p.vendor_product_number AS vendor_product_number, p.rating AS rating,
    p.description AS description, p.images AS images,
    p.total_sold AS total_sold
    ORDER BY total_sold DESC
    LIMIT 10
    """
    best_sellers = run_query(query)
    # print(f"Found {len(best_sellers)} best sellers") # Debug print

    # If the database has less than 10 best sellers, get random products excluding already selected ones
    if len(best_sellers) < 10:
        needed_count = 10 - len(best_sellers)
        random_query = """
        MATCH (p:Product)
        WHERE NOT p.product_id IN $excluded_ids
        RETURN p.name AS name, p.price AS price, p.product_id AS product_id,
        p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
        p.vendor_product_number AS vendor_product_number, p.rating AS rating,
        p.description AS description, p.images AS images,
        p.total_sold AS total_sold
        ORDER BY rand()
        LIMIT $needed_count;
        """
        product_ids = {product["product_id"] for product in best_sellers}
        random_products = run_query(random_query, {"excluded_ids": list(product_ids), "needed_count": needed_count})
        
        # Add the randomly-selected products to the best_sellers list
        for product in random_products:
            product["total_sold"] = 0  # Since these weren't bought, set total_sold to 0
            best_sellers.append(product)
        # print(f"Added {len(random_products)} random products to the best sellers list") # Debug print

    return jsonify(best_sellers)


# TODO: function to Sort Recommendations based on personal buying history (added-to-cart count).
# Recommend products in the user's cart, ranked by:
#     1. The number of times added to the cart (cart_quantity).
#     2. The most recent add timestamp if quantities are the same.
# Input: user_id
# Output: recommendations
@app.route("/cart/recommendations", methods=["GET"])
def get_cart_recommendations():
    user_id = int(request.args.get("user_id"))
    #print(user_id)
    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    query = """
    MATCH (u:User {user_id: $user_id})-[:IN_THE_CART]->(p:Product)
    MATCH (c:Cart {user_id: $user_id, product_id: p.product_id})
    RETURN  p.name AS name, p.price AS price, p.product_id AS product_id, 
            p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
            p.vendor_product_number AS vendor_product_number, p.rating AS rating,
            p.description AS description, p.images AS images,
            p.total_sold AS total_sold, c.quantity AS In_cart_Quantity
    ORDER BY In_cart_Quantity DESC, c.add_timestamps[-1] DESC
    LIMIT 10  
    """
    recommendations = run_query(query, {"user_id": user_id})
    if len(recommendations) < 10:
        needed_count = 10 - len(recommendations)
        random_query = """
        MATCH (p:Product)
        WHERE NOT p.product_id IN $excluded_ids
        RETURN p.name AS name, p.price AS price, p.product_id AS product_id,
        p.shipping_condition AS shipping_condition, p.storage_temp AS storage_temp, 
        p.vendor_product_number AS vendor_product_number, p.rating AS rating,
        p.description AS description, p.images AS images,
        p.total_sold AS total_sold
        ORDER BY rand()
        LIMIT $needed_count;
        """
        product_ids = {product["product_id"] for product in recommendations}
        random_products = run_query(random_query, {"excluded_ids": list(product_ids), "needed_count": needed_count})
        
        # Add the randomly-selected products to the recommendations list
        for product in random_products:
            product["total_sold"] = 0  # Since these weren't bought, set total_sold to 0
            recommendations.append(product)
        # print(f"Added {len(random_products)} random products to the best sellers list")
    return jsonify(recommendations)

# Get all category names
# Input: None
# Output: List of category names
@app.route("/categories", methods=["GET"])
def get_all_categories():
    try:
        query = """
        MATCH (c:Category)
        RETURN DISTINCT c.name AS name
        ORDER BY name
        """
        categories = run_query(query)
        category_names = [record["name"] for record in categories]
        return jsonify(category_names)
    except Exception as e:
        print(f"Error fetching categories: {str(e)}")
        return jsonify({"error": f"Server error: {str(e)}"}), 500

# Products for shopify
# timestamp/cache
@app.route('/api/shopify/products', methods=['GET'])
def get_products_for_shopify():
    query = """
    MATCH (p:Product)
    RETURN {
        product_id: p.product_id,
        title: p.name,
        body_html: p.description,
        vendor: p.vendor_product_number,
        product_type: 'Biotech Kit',
        variants: [{
            price: toString(p.price),
            sku: COALESCE(p.vendor_product_number, 'ID-' + toString(p.product_id)),
            title: 'Default Variant'
        }],
        images: [img IN p.image_urls | {src: img}]
    } AS shopify_product
    """
    products = run_query(query)
    return jsonify(products)

@app.route("/api/shopify/checkout", methods=["GET"])
def shopify_checkout_url():
    print(request.args.get("user_id", type=int))
    user_id = request.args.get("user_id", type=int)
    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    # Get all cart items and their quantities
    cart_items_query = """
    MATCH (c:Cart {user_id: $user_id})
    RETURN c.product_id AS product_id, c.quantity AS quantity
    """
    cart_items = run_query(cart_items_query, {"user_id": user_id})

    if not cart_items:
        return jsonify({"error": "Cart is empty"}), 400
    print(cart_items)
    shopify_cart = {}
    for cart_item in cart_items:
        variant_id = get_variant_id_by_product_id(cart_item['product_id'])
        shopify_cart[variant_id] = cart_item['quantity']
    print(shopify_cart)
    # Build the Shopify checkout URL
    cart_str = ",".join(
        f"{variant_id}:{shopify_cart[variant_id]}"
        for variant_id in shopify_cart.keys()
    )
    checkout_url = f"https://{SHOPIFY_CONFIG['shop_name']}.myshopify.com/cart/{cart_str}"
    print(checkout_url)
    return jsonify({"checkout_url": checkout_url})

def get_variant_id_by_product_id(product_id):
    query = """
    MATCH (p:Product {product_id: $product_id})
    RETURN p.shopify_variant_id AS variant_id
    """
    result = run_query(query, {"product_id": product_id})
    if result and result[0]["variant_id"]:
        return result[0]["variant_id"]
    return None

if __name__ == "__main__":
     ssl_context=('/etc/letsencrypt/live/lakeviewbiotech.com/fullchain.pem', '/etc/letsencrypt/live/lakeviewbiotech.com/privkey.pem')
     app.run(host="0.0.0.0", port=5005)
