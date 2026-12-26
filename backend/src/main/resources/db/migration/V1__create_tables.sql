create table users (
    user_id  bigint generated always as identity primary key, 
    name varchar(100) not null, 
    email varchar(254) not null, 
    password_hash varchar(255) not null
); 

-- Emails are unique, there cases don't matter, also spaces around them
create unique index ux_users_email on users (lower(trim(email)));

Create table menu_items (
    item_id bigint generated always as identity primary key, 
    name varchar(100) not null, 
    description TEXT, 
    price numeric(10,2) not null check (price >= 0), 
    category varchar(50) not null, 
    image_url text
); 

Create table orders (
    order_id bigint generated always as identity primary key, 
    user_id bigint references users (user_id), 
    guest_email varchar(254), 
    order_date timestamptz not null default current_timestamp, 
    total_price numeric(10,2) not null check (total_price >= 0), 
    status  varchar(30) not null default 'Pending'
        check (status in ('Pending', 'Preparing', 'Ready for pickup', 'Completed', 'Cancelled')), 
    estimated_pickup_time timestamptz not null, 
    tracking_token_hash varchar(255) unique, 
    constraint ck_orders_one_customer
        check(num_nonnulls(user_id, guest_email) = 1),
    constraint ck_orders_tracking_for_guests
        check((guest_email is null) = (tracking_token_hash is null)), 
    constraint ck_orders_pickup_after_order
        check (estimated_pickup_time > order_date)
); 

create index ix_orders_user_id on orders (user_id);

Create table order_items (
    order_item_id bigint generated always as identity primary key, 
    order_id bigint not null references orders (order_id), 
    item_id bigint not null references menu_items (item_id), 
    quantity integer not null check (quantity > 0), 
    unit_price numeric(10,2) not null check (unit_price >= 0), 
    constraint ux_order_items_order_item unique (order_id, item_id)
);

create index ix_order_items_item_id on order_items (item_id); 

-- This is for issue #26 sample menu data
insert into menu_items (name, description, price, category, image_url) values 
('Double Cheeseburger', 'Two beef patties with melted cheese and pickles.', 9.99, 'Burgers',
 'https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=800&auto=format&fit=crop'),
('Crispy Chicken Burger', 'Crispy fried chicken on a toasted bun.', 8.99, 'Burgers',
 'https://images.unsplash.com/photo-1761515397046-44035db91504?w=800&auto=format&fit=crop'),
('Veggie Burger', 'Veggie patty with tomato, lettuce and cheese.', 8.49, 'Burgers',
 'https://images.unsplash.com/photo-1788601405384-c749fb2147f9?w=800&auto=format&fit=crop'),
('French Fries', 'Golden, crispy and lightly salted.', 3.50, 'Sides',
 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=800&auto=format&fit=crop'),
('Onion Rings', 'Battered onion rings fried until crunchy.', 4.25, 'Sides',
 'https://images.unsplash.com/photo-1639024471283-03518883512d?w=800&auto=format&fit=crop'),
('Strawberry Shake', 'Thick and creamy strawberry milkshake.', 4.99, 'Drinks',
 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=800&auto=format&fit=crop'),
('Lemonade', 'Chilled lemonade with a tart finish.', 2.99, 'Drinks',
 'https://images.unsplash.com/photo-1623084921164-4a8c5c37a912?w=800&auto=format&fit=crop'),
('Chocolate Brownie', 'Rich, fudgy chocolate brownie.', 3.75, 'Desserts',
 'https://images.unsplash.com/photo-1636743715220-d8f8dd900b87?w=800&auto=format&fit=crop');