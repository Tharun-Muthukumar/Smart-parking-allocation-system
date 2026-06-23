# MySQL Connection and Data Retrieval Guide

## 1. How backend connects to MySQL

The connection is handled in [src/config/db.js](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\src\config\db.js).

```js
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});
```

### What this means

- `mysql2/promise` lets Node.js talk to MySQL
- `createPool()` creates a connection pool
- Pooling is better than opening a new connection for every request
- Database credentials are read from the `.env` file

## 2. How to configure the `.env` file

Create a file named `.env` in the project root:

```env
PORT=3000
SESSION_SECRET=change_this_secret_key
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_parking_db
DB_TIMEZONE=local
```

If your MySQL username is `root` and your password is `root123`, then:

```env
DB_USER=root
DB_PASSWORD=root123
```

## 3. How data is retrieved from MySQL

The app uses parameterized SQL queries. Example from the user module:

```js
const [rows] = await pool.query(
  `SELECT mobile_number, vehicle_number, slot_id, entry_time
   FROM parking_records
   WHERE mobile_number = ? AND vehicle_number = ?`,
  [mobileNumber, vehicleNumber]
);
```

### Retrieval flow

1. Frontend sends request using `fetch()`
2. Express receives the request
3. Controller runs SQL query using `pool.query()`
4. MySQL returns rows
5. Node.js converts the result into JSON
6. Frontend displays the returned data

## 4. How slot allocation is stored

When admin parks a vehicle:

```js
await connection.query(
  'UPDATE parking_slots SET is_occupied = TRUE WHERE slot_id = ?',
  [slotId]
);

await connection.query(
  `INSERT INTO parking_records
    (mobile_number, vehicle_number, slot_id, entry_time, rate_per_hour)
   VALUES (?, ?, ?, ?, ?)`,
  [mobileNumber, vehicleNumber, slotId, entryTime, ratePerHour]
);
```

### Meaning

- First, the slot is marked occupied
- Then, the active parking record is inserted
- These happen inside a transaction to avoid data mismatch

## 5. How bill data is retrieved and updated on exit

When admin exits a vehicle:

```js
const [rows] = await connection.query(
  `SELECT record_id, mobile_number, vehicle_number, slot_id, entry_time, rate_per_hour
   FROM parking_records
   WHERE vehicle_number = ?
   LIMIT 1
   FOR UPDATE`,
  [vehicleNumber]
);
```

After retrieving the record:

- Entry time is read
- Exit time is taken from the current system time
- Bill is calculated in Node.js
- Exit details are inserted into `parking_history`
- Active record is deleted from `parking_records`
- Slot is marked free in `parking_slots`

## 6. Why parameterized queries are used

This format:

```js
pool.query('SELECT * FROM parking_records WHERE vehicle_number = ?', [vehicleNumber]);
```

is better than:

```js
pool.query(`SELECT * FROM parking_records WHERE vehicle_number = '${vehicleNumber}'`);
```

because it helps prevent SQL injection.

## 7. Files to show your teacher

- [server.js](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\server.js)
- [src/config/db.js](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\src\config\db.js)
- [src/controllers/parkingController.js](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\src\controllers\parkingController.js)
- [db/schema.sql](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\db\schema.sql)
- [db/seed.sql](C:\Users\Arawal\OneDrive\Documents\Playground\smart-parking-system\db\seed.sql)

These files clearly show:

- backend to database connection
- SQL query execution
- data retrieval
- billing logic
- database design
