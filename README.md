# Smart Parking Management System

A web-based parking management application built with **Node.js, Express.js, and MySQL**. The project provides driver registration and login, parking-lot and slot availability, booking management, and an administrator dashboard.

## Features

### Driver features
- Register an account and log in.
- View available parking lots.
- Check parking-slot availability for a selected date and time.
- Filter available slots by vehicle type: car, bike, or EV.
- Book a parking slot and view the booking amount.
- View personal bookings and cancel eligible future bookings.

### Administrator features
- View dashboard statistics, including users, parking lots, slots, bookings, active bookings, and gross revenue.
- Add, view, activate, or deactivate parking lots.
- Add and update parking slots.
- View users and activate or deactivate user accounts.
- View all bookings.

### Application features
- Password hashing with `bcryptjs`.
- Session-based authentication using `express-session`.
- Role-based access control for protected administrator and driver routes.
- MySQL connection pooling using `mysql2`.
- A health endpoint to check whether the application can connect to the database.

## Technology Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Database | MySQL |
| Database driver | mysql2 |
| Authentication | express-session, bcryptjs |
| Configuration | dotenv |
| Frontend | HTML, JavaScript |

## Project Structure

```text
smart-parking-system/
├── database/
│   ├── schema.sql
│   └── sample-data.sql
├── public/
│   ├── admin-dashboard.html
│   ├── booking.html
│   ├── dashboard.html
│   ├── login.html
│   ├── my-bookings.html
│   ├── register.html
│   └── js/
│       ├── admin.js
│       ├── auth.js
│       ├── availability.js
│       ├── dashboard.js
│       └── my-bookings.js
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── admin.controller.js
│   │   ├── auth.controller.js
│   │   ├── booking.controller.js
│   │   └── parking.controller.js
│   ├── middleware/
│   │   └── auth.middleware.js
│   └── routes/
│       ├── admin.routes.js
│       ├── auth.routes.js
│       ├── booking.routes.js
│       └── parking.routes.js
├── .env                 # Create this locally; do not commit it
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── test-db.js
```

## Prerequisites

Install the following before running the project:

- [Node.js](https://nodejs.org/) and npm
- [MySQL Server](https://dev.mysql.com/downloads/mysql/)
- A MySQL client such as MySQL Workbench or the MySQL command-line client
- Git (optional, for cloning the repository)

## Installation and Setup

### 1. Get the project

Clone the repository:

```bash
git clone https://github.com/venkatramr-0/-smart-parking-system.git
cd -smart-parking-system
```

Alternatively, open the downloaded project folder in VS Code.

### 2. Install dependencies

Run this command from the project root (the folder containing `package.json`):

```bash
npm install
```

### 3. Create the MySQL database

Run the database schema script using MySQL Workbench or the MySQL command line:

```bash
mysql -u root -p < database/schema.sql
```

The script creates the `smart_parking_db` database and its tables:

- `users`
- `parking_lots`
- `parking_slots`
- `bookings`

Optional: add the demonstration parking lot and sample parking slots:

```bash
mysql -u root -p smart_parking_db < database/sample-data.sql
```

### 4. Configure environment variables

Create a file named **`.env`** in the project root, alongside `server.js` and `package.json`.

Add your own local MySQL connection details and a private session secret:

```env
PORT=3000
SESSION_SECRET=replace_this_with_a_long_random_secret
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_parking_db
DB_PORT=3306
```

Change the values to match your local MySQL setup. The application requires `SESSION_SECRET`, `DB_HOST`, `DB_USER`, and `DB_NAME`. `PORT` and `DB_PORT` are optional; the defaults are `3000` and `3306` respectively.

**Important:** Never upload `.env` to GitHub. It contains private configuration and credentials. The project's `.gitignore` excludes `.env` and `node_modules/`.

### 5. Start the application

```bash
npm start
```

Or run:

```bash
node server.js
```

When the server starts, open this address in your browser:

```text
http://localhost:3000
```

The root page redirects to the login page. To check the server and database connection, open:

```text
http://localhost:3000/health
```

A successful health response is similar to:

```json
{
  "status": "ok",
  "database": "connected"
}
```

## Creating an Administrator Account

New registrations receive the `driver` role by default. To use the administrator dashboard:

1. Start the application and register an account through the registration page.
2. Open MySQL Workbench or the MySQL command line and select `smart_parking_db`.
3. Promote that account by running the following query, replacing the email with the address used during registration:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'admin@example.com';
```

4. Log out and log in again so the new role is loaded into the session.
5. Open the administrator dashboard at:

```text
http://localhost:3000/admin-dashboard.html
```

Only grant the administrator role to trusted accounts.

## Main API Routes

All request bodies that contain data should be sent as JSON or URL-encoded form data, as appropriate. Routes marked as protected require a logged-in session. Administrator routes also require the `admin` role.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a user | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/auth/logout` | Log out | Authenticated |
| GET | `/api/auth/me` | Get the logged-in user's details | Authenticated |
| GET | `/api/parking-lots` | List active parking lots | Authenticated |
| GET | `/api/parking-lots/:lotId/availability` | Check slot availability; accepts `start`, `end`, and optional `type` query parameters | Authenticated |
| POST | `/api/bookings` | Create a booking | Driver |
| GET | `/api/bookings/my` | List the logged-in driver's bookings | Driver |
| PATCH | `/api/bookings/:bookingId/cancel` | Cancel an eligible future booking | Driver |
| GET | `/api/admin/stats` | Get dashboard statistics | Admin |
| GET | `/api/admin/parking-lots` | List all parking lots | Admin |
| POST | `/api/admin/parking-lots` | Add a parking lot | Admin |
| PATCH | `/api/admin/parking-lots/:lotId/status` | Activate or deactivate a parking lot | Admin |
| GET | `/api/admin/parking-lots/:lotId/slots` | List slots for a parking lot | Admin |
| POST | `/api/admin/parking-lots/:lotId/slots` | Add a parking slot | Admin |
| PATCH | `/api/admin/slots/:slotId` | Update a parking slot | Admin |
| GET | `/api/admin/users` | List users | Admin |
| PATCH | `/api/admin/users/:userId/status` | Activate or deactivate a user | Admin |
| GET | `/api/admin/bookings` | List all bookings | Admin |
| GET | `/health` | Check application/database health | Public |

## Notes

- Booking availability is checked against existing confirmed bookings for the selected time range.
- Booking charges are calculated by started hours using the parking lot's hourly rate.
- The application uses server-side sessions. The current local development configuration sets the session cookie's `secure` option to `false`; review the session and cookie settings before deploying over HTTPS in production.
- The project is intended to be run locally with a configured MySQL database. A production deployment will need appropriate hosting, HTTPS, secure secrets, and production session-store configuration.

## License

No license has been specified for this repository yet. Add a license file if you intend to define permissions for reuse or distribution.
