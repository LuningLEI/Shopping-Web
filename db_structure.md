## Database Structure:

### Node:

#### User Counter Node

#### Product Counter Node

#### User Node

- user_id (int, auto-increment)
- password (String)
- email (String)
- street_address (String)
- state (String)
- country (String)

#### User sample

(e-mail and password come from registration. In registration, the user needs to fill in their e-mail and password for a new account, and the database will store their user information with an auto-increment user_id)

- user_id: 1
- password: 12345678
- email: abby.@gmail.com
- street_address: “”
- state: “”
- country: “”

#### Product Node

- product_id (auto-increment)
- name (string)
- price (string)
- shipping_condition (String)
- storage_temp (string)
- vendor_product_number (string)
- rating (int)
- description (string)
- image (base64 data, string)
- total_sold (int, number of times bought by all users)

#### Product sample

(Currently all product information comes from invent2025_formatted.xlsx. Whenever a new product’s information needs to be stored into the database, assign the product with an auto-increment product_id)

- product_id: 1
- name: Minute TM Cytoplasmic and Nuclear Fractionation kit (50 Tests)
- price: 450.0
- shipping_condition: Ambient
- storage_temp: 4oC
- vendor_product_number: SC-012
- rating: 0
- description: "xxx"
- image: "xxx"
- total_sold: 7

#### Category Node

- name(String, Room Temperature, Above Zero, Below Zero)

#### Category sample

- name: Room Temperature

#### Browsed Node

- user_id (int, exist in the User node)
- product_id (int, exist in the Product node)
- number_of_clickings (int)
- clicking_timestamps (timestamp)

##### Browsed sample:

(meaning user 1 clicked the product 1 for 3 times at time 2025-03-06T22:04:37.662937, 2025-03-06T22:16:19.666433, 2025-03-06T22:16:34.248630)

- user_id: 1
- product_id: 1
- number_of_clickings: 3
- clicking_timestamps: 2025-03-06T22:04:37.662937, 2025-03-06T22:16:19.666433, 2025-03-06T22:16:34.248630

#### Cart Node

- quantity (int, quantity that user wants to buy)
- user_id (int, exists in the User node)
- product_id (int, exists in the Product node)
- add_timestamps (timestamp)

#### Cart Node Sample:

- quantity: 6,
- user_id: 1,
- product_id 1,
- add_timestamps: [1742462307776,1742462400916]

#### Purchased Node

- order_id (int but not unique or auto-incrementing for each row)
- quantity (int, quantity that user already bought)
- user_id (int, exists in the User node)
- product_id (int, exists in the Product node)
- purchased_timestamp (timestamp)

#### Purchased Node Sample:

- quantity: 1
- user_id: 2
- product_id: 30
- purchased_timestamp: 1742474452067
- order_id: 3

### Relationships:

1. User - [: IN_THE_CART] - Product (When user on the website clicks on add to cart for a product, then the relationship is build)
2. Product - [: BELONGS_TO] - Category (When the product is created, then the BELONGS_TO relationship is built)
