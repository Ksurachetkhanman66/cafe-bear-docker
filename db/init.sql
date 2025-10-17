-- Users (เดโม: รหัสผ่าน plain text เพื่อความง่ายของงานสาธิต)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,
  display_name VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO users (username, password, display_name) VALUES
('bear', '123456', 'Brown Bear');

-- Products
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  image_url VARCHAR(255),
  category VARCHAR(50) DEFAULT 'coffee',
  is_active TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO products (name, price, image_url, category) VALUES
('Brown Bear Latte', 85.00, 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?q=80&w=1200', 'coffee'),
('Caramel Honey Cub', 95.00, 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?q=80&w=1200', 'coffee'),
('Mocha Paw', 90.00, 'https://images.unsplash.com/photo-1512568400610-62da28bc8a13?q=80&w=1200', 'coffee'),
('Cocoa Bear', 75.00, 'https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=1200', 'cocoa'),
('Honey Toast', 79.00, 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?q=80&w=1200', 'bakery'),
('Berry Cheesecake', 119.00, 'https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?q=80&w=1200', 'bakery');

-- Orders + Items
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  qty INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
