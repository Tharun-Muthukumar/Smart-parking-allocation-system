# Smart Parking Allocation and Billing System

This is a complete DBMS + Web Development project built with HTML, CSS, JavaScript, Node.js, Express.js, and MySQL. The system manages the full parking lifecycle:

`Vehicle Entry -> Slot Allocation -> Time Tracking -> Billing -> Vehicle Exit -> Slot Release`

It includes:

- User module for view-only parking status checking
- Admin login module for full parking control
- Automatic slot allocation
- Real-time slot availability dashboard
- Time-based bill generation
- Parking history and daily analytics
- Clean database design with active-record cleanup after exit

## 1. Project Structure

```text
smart-parking-system/
├── db/
│   ├── schema.sql
│   └── seed.sql
├── public/
│   ├── css/styles.css
│   ├── js/admin.js
│   ├── js/user.js
│   ├── admin.html
│   └── index.html
├── src/
│   ├── config/db.js
│   ├── controllers/authController.js
│   ├── controllers/parkingController.js
│   ├── middleware/authMiddleware.js
│   ├── routes/adminRoutes.js
│   ├── routes/authRoutes.js
│   ├── routes/publicRoutes.js
│   └── services/parkingService.js
├── .env.example
├── package.json
├── PRESENTATION_GUIDE.md
├── MYSQL_CONNECTION_GUIDE.md
└── server.js
```

## 2. Main Features

- Automatic first-free-slot allocation
- User can check whether a vehicle is parked
- User can view only slot number and entry time
- Admin can park vehicles with rate per hour
- Admin can exit vehicles and generate bill
- Slot becomes free after exit
- Active parking records are deleted after exit
- Completed transactions are stored in parking history
- Dashboard shows total slots, occupied slots, available slots, revenue, and peak hour

## 3. Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- Database: MySQL
- Architecture: Client-Server
- Billing: Time-based with rounded-up hours

## 4. How to Run the Project

### Step 1: Create the database

Open MySQL and run:

```sql
SOURCE path_to_project/db/schema.sql;
SOURCE path_to_project/db/seed.sql;
```

If `SOURCE` does not work in your tool, open the files and execute the SQL manually.

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Create environment file

Create a `.env` file from `.env.example`:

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

### Step 4: Start the server

```bash
npm start
```

Then open:

- User module: [http://localhost:3000](http://localhost:3000)
- Admin module: [http://localhost:3000/admin](http://localhost:3000/admin)

Default admin credentials:

- Username: `admin`
- Password: `admin123`

## 5. Billing Formula

```text
Total Fee = Number of Hours x Rate Per Hour
```

Rule:

- Duration is calculated from system time
- Partial hours are rounded up
- Minimum billable duration is 1 hour

Example:

- Entry time: 10:10 AM
- Exit time: 11:25 AM
- Duration: 1 hour 15 minutes
- Billable hours: 2
- Rate per hour: Rs. 40
- Total fee: Rs. 80

## 6. Database Tables

### `admins`

- `admin_id`
- `username`
- `password`

### `parking_slots`

- `slot_id`
- `is_occupied`

### `parking_records`

- `record_id`
- `mobile_number`
- `vehicle_number`
- `slot_id`
- `entry_time`
- `rate_per_hour`

### `parking_history`

This is an enhancement added to make the project more presentable.

- `history_id`
- `mobile_number`
- `vehicle_number`
- `slot_id`
- `entry_time`
- `exit_time`
- `parked_hours`
- `rate_per_hour`
- `total_amount`
- `payment_mode`

## 7. Request Flow

### User status check

1. User enters mobile number and vehicle number.
2. `public/js/user.js` sends a `GET` request to `/api/public/vehicle-status`.
3. Express route calls `getVehicleStatus()`.
4. MySQL checks `parking_records`.
5. Matching data is returned as JSON.
6. The UI displays slot number and entry time or "not parked".

### Vehicle IN

1. Admin logs in.
2. Admin submits vehicle details and rate.
3. `public/js/admin.js` sends a `POST` request to `/api/admin/vehicle-in`.
4. Controller checks if the vehicle already exists.
5. System finds the first free slot.
6. Slot is marked occupied.
7. Active parking record is inserted into `parking_records`.
8. Dashboard refreshes automatically.

### Vehicle OUT

1. Admin enters vehicle number.
2. Server fetches the active parking record.
3. Parking duration is calculated from entry time to current time.
4. Hours are rounded up.
5. Bill is generated.
6. Transaction is moved to `parking_history`.
7. Active record is deleted.
8. Slot is marked free again.

## 8. What Makes This Project Strong for Submission

- The frontend is neat, modern, and responsive instead of looking basic
- The backend uses clean route-controller-service separation
- The system uses proper SQL operations: `SELECT`, `INSERT`, `UPDATE`, and `DELETE`
- The project demonstrates complete DBMS workflow
- The dashboard gives extra value beyond minimum syllabus expectations
- Parking history and analytics make the presentation stronger

## 9. Future Scope

These can be mentioned to the teacher as next-level improvements:

- QR or RFID-based automated entry
- Real online payment gateway integration
- SMS alerts for parking confirmation
- Mobile application for users
- IoT-based sensor integration
- Peak-hour prediction using analytics

## 10. Important Note

For a production-level system, improve these two points:

- Store admin passwords in hashed format instead of plain text
- Use a database-backed session store instead of the default in-memory session store

This project is intentionally kept simple, understandable, and easy to demonstrate in a college lab environment.
