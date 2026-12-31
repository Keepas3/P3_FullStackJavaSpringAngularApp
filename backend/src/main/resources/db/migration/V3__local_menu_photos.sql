-- Replace only the original sample photo URLs. Leave custom menu photos alone.
UPDATE menu_items AS item
SET image_url = photo.local_path
FROM (VALUES
    ('https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=800&auto=format&fit=crop', '/home/cheeseburger.jpg'),
    ('https://images.unsplash.com/photo-1761515397046-44035db91504?w=800&auto=format&fit=crop', '/home/pickup.jpg'),
    ('https://images.unsplash.com/photo-1788601405384-c749fb2147f9?w=800&auto=format&fit=crop', '/menu/veggie-burger.jpg'),
    ('https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=800&auto=format&fit=crop', '/home/fries.jpg'),
    ('https://images.unsplash.com/photo-1639024471283-03518883512d?w=800&auto=format&fit=crop', '/menu/onion-rings.jpg'),
    ('https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=800&auto=format&fit=crop', '/home/shake.jpg'),
    ('https://images.unsplash.com/photo-1623084921164-4a8c5c37a912?w=800&auto=format&fit=crop', '/menu/lemonade.jpg'),
    ('https://images.unsplash.com/photo-1636743715220-d8f8dd900b87?w=800&auto=format&fit=crop', '/menu/brownie.jpg')
) AS photo(original_url, local_path)
WHERE item.image_url = photo.original_url;
