const db = require("../config/database");

const queries = [
  `
  CREATE TABLE IF NOT EXISTS Network_IP_Pool (
    ip_id INT AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(15) NOT NULL UNIQUE,
    room_id INT NOT NULL,
    device_id INT NULL,
    is_assigned BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (room_id) REFERENCES Rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (device_id) REFERENCES Devices(device_id) ON DELETE SET NULL
  )
  `,
  `
  CREATE TABLE IF NOT EXISTS Network_Rules (
    rule_id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('device_block', 'domain_block') NOT NULL,
    target VARCHAR(255) NOT NULL,
    is_scheduled BOOLEAN DEFAULT FALSE,
    start_time TIME NULL,
    end_time TIME NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )
  `,
  `
  CREATE TABLE IF NOT EXISTS Network_Logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    ip_address VARCHAR(15) NULL,
    user_name VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
  `
];

async function migrate() {
  for (let q of queries) {
    await new Promise((resolve, reject) => {
      db.query(q, (err) => {
        if (err) {
          console.error("Error running query:", q);
          console.error(err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
  console.log("Migration completed successfully.");
  process.exit(0);
}

migrate();
