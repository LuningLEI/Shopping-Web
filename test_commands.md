## Testing Steps:

1. Clean Database
2. In terminal 1, run: python import_products.py
3. In terminal 1, run: python apis.py
4. Create a new terminal window
5. In terminal 2, run the following testing commands sequentially

## Testing Commands:

### Testing Getting Products by Category

curl -X GET "http://localhost:5001/products/category?name=All" -H "Content-Type: application/json"

This should show the list of all products

curl -X GET "http://localhost:5001/products/category?name=4%20degree" -H "Content-Type: application/json"

This should show the list of products stored in 4 degrees

curl -X GET "http://localhost:5001/products/category?name=-20%20degree" -H "Content-Type: application/json"

This should show the list of products stored in -20 degrees

### Testing Registration:

#### Test: new user

curl -X POST http://localhost:5001/api/register -H "Content-Type: application/json" -d '{"email": "test@example.com", "password": "password123"}'

This should show the message: Registration successful

In the database, a new User node is created with user_id = 1 based on e-mail and password

#### Test: new user

curl -X POST http://localhost:5001/api/register -H "Content-Type: application/json" -d '{"email": "test2@example.com", "password": "password123"}'

This should show the message: Registration successful

In the database, a new User node is created with user_id = 2 based on e-mail and password

#### Test: invalid e-mail/user already exists

curl -X POST http://localhost:5001/api/register -H "Content-Type: application/json" -d '{"email": "test@example.com", "password": "password123"}'

This should show the message: E-mail already exists because there is already a user e-mail exist in the database

#### Test: new user

curl -X POST http://localhost:5001/api/register -H "Content-Type: application/json" -d '{"email": "test3@example.com", "password": "password123"}'

This should show the message: Registration successful

In the database, a new User node is created with user_id = 3 based on e-mail and password

### Testing Login

#### Test: user login

curl -X POST http://localhost:5001/api/login -H "Content-Type: application/json" -d '{"email": "test@example.com", "password": "password123"}'

This should show the message: Login successfull and user_id = 1

#### Test: user login

curl -X POST http://localhost:5001/api/login -H "Content-Type: application/json" -d '{"email": "test2@example.com", "password": "password123"}'

This should show the message: Login successfull and user_id = 2

#### Test: user login

curl -X POST http://localhost:5001/api/login -H "Content-Type: application/json" -d '{"email": "test3@example.com", "password": "password123"}'

This should show the message: Login successfull and user_id = 3

#### Test: invalid password

curl -X POST http://localhost:5001/api/login -H "Content-Type: application/json" -d '{"email": "test@example.com", "password": "password125"}'

This should show the message: Invalid e-mail or password because the entered password is invalid

### Test: invalid e-mail

curl -X POST http://localhost:5001/api/login -H "Content-Type: application/json" -d '{"email": "test4@example.com", "password": "password123"}'

This should show the message: Invalid e-mail or password because the entered e-mail is invalid

### Testing Adding to Browsing History:

#### Test: add new browse record(init click_count)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1}'

This should show the message: Browsing record created successfully

In the database, a Browsed node is created with user_id = 1 and product_id = 1 and number_of_clickings = 1

#### Test: add new browse record(update click_count)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1}'

This should show the message: Browsing record created successfully

In the database, the Browsed node with user_id = 1 and product_id = 1 is updated with number_of_clickings = 2

#### Test: new browse record(update click_count)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1}'

This should show the message: Browsing record created successfully

In the database, the Browsed node with user_id = 1 and product_id = 1 is updated with number_of_clickings = 3

#### Test: new browse record(init click_count for another product)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 2}'

This should show the message: Browsing record created successfully

In the database, a Browsed node is created with user_id = 1 and product_id = 2 and number_of_clickings = 1

#### Test: new browse record(update click_count for the other product)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 2}'

This should show the message: Browsing record created successfully

In the database, the Browsed node with user_id = 1 and product_id = 2 is updated with number_of_clickings = 2

#### Test: new browse record(init click_count for another user)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 2, "product_id": 1}'

This should show the message: Browsing record created successfully

In the database, a Browsed node is created with user_id = 2 and product_id = 1 and number_of_clickings = 1

#### Test: new browse record(update click_count for the other user)

curl -X POST http://localhost:5001/browse/create -H "Content-Type: application/json" -d '{"user_id": 2, "product_id": 1}'

This should show the message: Browsing record created successfully

In the database, the Browsed node with user_id = 2 and product_id = 1 is updated with number_of_clickings = 2

TODO: add tests for invalid user_id and prouct_id for Browsing

### Tesing Getting Browsing History:

#### Test: get browsed history(user already browsed something)

curl -X GET "http://localhost:5001/browse?user_id=1" -H "Content-Type: application/json"

This should return a list of 10 products (browsed and random) that the user_id=1 browsed most

#### Test: get browsed history(user already browsed something)

curl -X GET "http://localhost:5001/browse?user_id=2" -H "Content-Type: application/json"

This should return a list of 10 products (browsed and random) that the user_id=2 browsed most

#### Test: get browsed history(user never browsed something)

curl -X GET "http://localhost:5001/browse?user_id=3" -H "Content-Type: application/json"

This should return a list of 10 random products for user_id=3

TODO: add testing for invalid user_id when getting browsing history

### Testing Add to Cart

#### Test: add product to cart (init quantity)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1, "quantity": 2}'

This should shows the message: Product 1 added to User 1's cart with Quantity 2

In the database, a new Cart node is created with product_id = 1 and user_id = 1 and quantity = 2

Also, the IN_THE_CART relationship between product_id = 1 and user_id = 1 is created

#### Test: add product to cart (update quantity)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1, "quantity": 4}'

This should shows the message: Product 1 added to User 1's cart with Quantity 4

In the database, the Cart node with product_id = 1 and user_id = 1 is updated with quantity = 6

#### Test: remove product from cart (update quantity)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1, "quantity": -1}'

This should shows the message: Product 1 added to User 1's cart with Quantity -1

In the database, the Cart node with product_id = 1 and user_id = 1 is updated with quantity = 5

#### Test: add product to cart (init quantity for another product)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 2, "quantity": 3}'

This should shows the message: Product 2 added to User 1's cart with Quantity 3

In the database, a new Cart node is created with product_id = 2 and user_id = 1 and quantity = 3

Also, the IN_THE_CART relationship between product_id = 2 and user_id = 1 is created

#### Test: add product to cart (init quantity for another user)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 2, "product_id": 30, "quantity": 1}'

This should shows the message: Product 30 added to User 2's cart with Quantity 1

In the database, a new Cart node is created with product_id = 30 and user_id = 2 and quantity = 1

Also, the IN_THE_CART relationship between product_id = 30 and user_id = 3 is created

TODO: add tests for invalid user_id and prouct_id and quantity (equal to zero) for Adding to Cart

### Testing View Cart

#### Test: get cart

curl -X GET "http://localhost:5001/cart/view?user_id=1" -H "Content-Type: application/json"

This should return a list of products insde the user_id=1's cart

#### Test: get cart

curl -X GET "http://localhost:5001/cart/view?user_id=2" -H "Content-Type: application/json"

This should return a list of products insde the user_id=2's cart

#### Test: get empty cart

curl -X GET "http://localhost:5001/cart/view?user_id=3" -H "Content-Type: application/json"

This should return a empty list [], showing the cart is empty

TODO: add testing for invalid user_id when getting browsing history

### Test Removing Product from Cart

#### Test: remove product_id = 27 from user_id = 1 cart

For futrue remove use:

curl -X POST "http://localhost:5001/cart/add" -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 27, "quantity": 1}'

This should shows the message: Product 27 added to User 1's cart with Quantity 1

In the database, a new Cart node is created with product_id = 27 and user_id = 1 and quantity = 1

Also, the IN_THE_CART relationship between product_id = 27 and user_id = 1 is created

curl -X POST "http://localhost:5001/cart/remove" -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 27}'

This should shows the message: Product 27 removed from User 1's cart

In the database, the Cart node with product_id = 27 and user_id = 1 and quantity = 1 is removed

Also, the IN_THE_CART relationship between product_id = 27 and user_id = 1 is removed

TODO: add tests for invalid user_id and prouct_id for Removing Product from Cart

### Testing Checkout

#### Test: checkout with empty cart

curl -X POST http://localhost:5001/checkout -H "Content-Type: application/json" -d '{"user_id": "3"}'

This should return an error message: Cart is empty. Cannot checkout.

#### Test: checkout for user_id = 1

curl -X POST http://localhost:5001/checkout -H "Content-Type: application/json" -d '{"user_id": "1"}'

This should shows a message that: Checkout successful and order_id = 1

In the database, som new Purchased nodes will be created with the same order_id = 1.

Also, the Cart nodes from user_id = 1 are all removed

Also, the IN_THE_CART relationships from user_id = 1 are all removed

#### Test: checkout second time with updated totoal_sold(new products inside the cart)

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 1, "quantity": 3}'

curl -X POST http://localhost:5001/cart/add -H "Content-Type: application/json" -d '{"user_id": 1, "product_id": 3, "quantity": 2}'

curl -X POST http://localhost:5001/checkout -H "Content-Type: application/json" -d '{"user_id": "1"}'

This should shows a message that: Checkout successful and order_id = 2

In the database, som new Purchased nodes will be created with the same order_id = 2.

Also, the Cart nodes from user_id = 1 are all removed

Also, the IN_THE_CART relationships from user_id = 1 are all removed

#### Test: checkout for another user_id = 2

curl -X POST http://localhost:5001/checkout -H "Content-Type: application/json" -d '{"user_id": "2"}'

This should shows a message that: Checkout successful and order_id = 3

In the database, som new Purchased nodes will be created with the same order_id = 3

Also, the Cart nodes from user_id = 2 are all removed

Also, the IN_THE_CART relationships from user_id = 2 are all removed

### Testing Best Sellers

curl -X GET "http://localhost:5001/best_sellers" -H "Content-Type: application/json"

This should return a list of 10 best seller products (bought and random) that the users in the databse bought most.

###  Testing Recommendation System 1

curl -X GET "http://localhost:5001/cart/recommendations1?user_id=1" -H "Content-Type: application/json"

 This should return the top 10 products with highest quantity in the user (userid = 1)'s cart

###  Testing Recommendation System 2
curl -X GET "http://localhost:5001/cart/recommendations2?user_id=1" -H "Content-Type: application/json"

 This should return the top 10 products that prioritize frequently browed products and suggest similar ones.

### TODO: Add product to backend database
