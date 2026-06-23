# Presentation Guide for Teacher

## 1. One-minute introduction

You can say:

> My project is a Database-Driven Smart Parking Allocation and Billing System. It automates the complete parking process using web technologies and MySQL. The system has two roles: user and admin. The user can only check whether a vehicle is parked, while the admin has full control to park vehicles, generate bills, and release slots. It uses automatic slot allocation, real-time slot status updates, and time-based billing.

## 2. Modules to explain

### User module

- User enters mobile number and vehicle number
- System checks active parking records
- If found, it shows slot number and entry time
- If not found, it shows that the vehicle is not parked
- User has view-only access

### Admin module

- Admin logs in using username and password
- Admin performs vehicle entry
- Admin performs vehicle exit
- System calculates bill automatically
- System frees the slot after exit

## 3. Database explanation

Say this:

> I used MySQL as the relational database. `parking_slots` stores slot occupancy status. `parking_records` stores only active parked vehicles. When a vehicle exits, the record is removed from `parking_records` and the slot is released. For better reporting, I also added `parking_history` to store completed transactions.

## 4. Billing logic explanation

Say this:

> Billing is based on system time. The difference between entry time and exit time is converted into hours. Partial hours are rounded up using `Math.ceil()`. Then total fee is calculated using the formula: total fee equals billable hours multiplied by rate per hour.

## 5. Why this project is not basic

- It is database-driven, not static
- It uses role separation
- It uses automatic slot allocation
- It has active record management and transaction flow
- It has billing automation
- It has a dashboard and analytics
- It is practical and can be implemented in real parking areas

## 6. Points to say for full marks

- The system solves a real-world problem
- It demonstrates DBMS concepts clearly
- It shows client-server architecture
- It uses CRUD operations
- It includes validation and transaction-safe updates
- It supports future enhancements
- It is ready for implementation with minimal changes

## 7. Viva questions with ready answers

### Q1. Why did you use MySQL?

Because this project needs structured relational data like slots, records, admin credentials, and billing details. MySQL is simple, reliable, and well-suited for DBMS projects.

### Q2. What happens when two vehicles come at the same time?

The backend uses database transactions and locks the free-slot selection step, so one slot is allocated safely at a time.

### Q3. Why did you delete parking records after exit?

Because `parking_records` is meant to store only active vehicles currently inside the parking area. This keeps live data clean and fast to query.

### Q4. Then how did you keep reports?

I added a separate `parking_history` table as an enhancement so the active table stays clean while completed transactions remain available for reporting and analytics.

### Q5. How do you calculate parking fee?

I take the difference between entry time and exit time, convert it to hours, round partial hours up, and multiply by the hourly rate.

### Q6. What are the future enhancements?

Online payment gateway, SMS notifications, mobile app, IoT-based sensor integration, and advanced analytics.

## 8. Demo sequence

Follow this order during presentation:

1. Show home page and user check module
2. Open admin panel
3. Login as admin
4. Park one vehicle
5. Show slot dashboard update
6. Use user module to show the same vehicle is parked
7. Exit the vehicle
8. Show the generated bill
9. Show slot released again
10. Show parking history entry

## 9. Final closing line

You can end with:

> This project combines DBMS concepts, backend logic, frontend usability, and real-world business logic in one complete system, so it is both academically strong and practically implementable.
