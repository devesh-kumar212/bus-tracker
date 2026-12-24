# TrackMyBus

A real-time smart public transport tracking and management system built with React, Vite, Tailwind CSS, Express, Socket.IO, SQLite, Supabase, and Leaflet.

## Overview

**TrackMyBus** connects passengers, bus drivers, and transit administrators on a single platform. Drivers stream live GPS coordinates from their devices, passengers view real-time bus locations and road-following routes on an interactive map, and administrators manage the fleet, drivers, routes, stops, and passenger feedback.

## Features

- **Passenger Live Tracker**
  - View active buses in real time with Live / Stale / Offline / Unavailable status indicators
  - Road-following route polylines (via OpenRouteService proxy / OSRM fallback) with ordered stops
  - Interactive Leaflet maps with Street & Satellite views and place search (Nominatim)
  - Live passenger geolocation ("Locate Me")
- **Driver Console**
  - Secure driver registration with email OTP verification and admin approval workflow
  - One-click Start / Stop GPS tracking using the browser Geolocation API
  - Real-time telemetry readout (latitude, longitude, accuracy, last update time)
- **Admin Dashboard**
  - Live fleet monitoring map via Socket.IO
  - Approve or reject pending driver registrations
  - Manage buses, drivers, routes, stops, and passenger complaints/feedback
- **Responsive Design**
  - Works seamlessly across mobile phones, tablets, and laptops

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Leaflet, Socket.IO Client, Lucide Icons, Supabase JS, Firebase
- **Backend:** Node.js, Express, Socket.IO, SQLite (`sqlite` / `sqlite3`), bcryptjs, JSON Web Tokens (`jsonwebtoken`), Nodemailer
- **Routing & Maps:** OpenStreetMap / Leaflet, OpenRouteService, OSRM, Nominatim

## Project Structure

```text
trackkmy bus/
├── backend/
│   ├── routes/          # Express API routes (auth, admin, driver, routing, passenger)
│   ├── sockets/         # Socket.IO real-time tracking handlers
│   ├── db.js            # SQLite database initialization
│   ├── schema.sql       # SQLite database schema
│   ├── supabase_schema.sql
│   ├── seed.js          # Sample seed data script
│   ├── server.js        # Backend entry point
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, MapContainer, MapView, RouteLayer
│   │   ├── pages/       # Landing, AuthPortal, AdminPortal, DriverPortal, PassengerDashboard
│   │   └── services/    # API, Auth, Routing, Places, Supabase, Location services
│   └── .env.example
├── .env.example
├── .gitignore
└── package.json         # Root scripts to run both frontend and backend concurrently
```

## Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/nikku125/TrackMyBus.git
   cd TrackMyBus
   ```

2. **Install dependencies:**
   ```bash
   npm run install-all
   ```

3. **Configure environment variables:**
   - Copy `backend/.env.example` to `backend/.env` and fill in your `JWT_SECRET` and SMTP/Gmail credentials.
   - Copy `frontend/.env.example` to `frontend/.env` and fill in your Supabase URL/anon key and optional OpenRouteService key.

   > Never commit `.env` files, Gmail app passwords, or private keys to Git.

4. **(Optional) Seed the SQLite database:**
   ```bash
   npm run seed --prefix backend
   ```
   > Note: Running `seed.js` clears existing SQLite tables before inserting sample data.

## Usage

Start both the backend and frontend together from the root directory:

```bash
npm run dev
```

- **Frontend:** http://localhost:5173/
- **Backend API & Socket.IO:** http://localhost:5000/

You can also run them individually:

```bash
npm run backend    # Starts Express + Socket.IO server on port 5000
npm run frontend   # Starts Vite dev server on port 5173
```

## License

This project is provided for educational and transit management purposes.
