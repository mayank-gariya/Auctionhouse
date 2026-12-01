<div align="center">

<img src="docs/screenshots/banner.png" alt="Auction House banner" width="100%">

# 🔨 Auction House

**Real-time auction rooms for you and your friends. Going once, going twice, sold!**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)

[Features](#-features) · [Screenshots](#-screenshots) · [Architecture](#-architecture) · [Getting started](#-getting-started) · [API](#-api-reference)

</div>

---

## 📖 About

Auction House lets a host open a private room, queue up items and run a live auction. Friends join with the Auction ID, pick a character, take a seat at the table and bid against each other in real time.

## ✨ Features

| | Feature | Description |
|---|---|---|
| ⚡ | Live bidding | Bids, timers and results reach everyone in the room instantly |
| 🎙️ | Host controls | Start, pause, resume, sell, move to the next item or end the auction |
| ⏱️ | Custom timer | The host chooses 10 to 300 seconds |
| 🎭 | Characters | Each participant picks a character that everyone can see |
| 🦀 | 3D scenes | Three.js crab and auction table |
| 💬 | Live chat feed | A running record of joins, bids and results |
| 📱 | Responsive | Layouts for phones, tablets and desktops |
| 🔐 | Secure sessions | JWT access and refresh tokens, hashed passwords, rate limits |

## 📸 Screenshots

| Home page | Sign up |
|:---:|:---:|
| <img src="docs/screenshots/landing.png" alt="Home page" width="420"> | <img src="docs/screenshots/auth.png" alt="Sign up" width="420"> |
| **Create or join** | **Character picker** |
| <img src="docs/screenshots/arena.png" alt="Create or join" width="420"> | <img src="docs/screenshots/character.png" alt="Character picker" width="420"> |
| **Live auction room** | **Mobile view** |
| <img src="docs/screenshots/room.png" alt="Live auction room" width="420"> | <img src="docs/screenshots/mobile.png" alt="Mobile view" width="420"> |

## 🏗 Architecture

<img src="docs/architecture.png" alt="System architecture: React frontend, Express and Socket.IO server, MongoDB database" width="100%">

- **REST** handles accounts, rooms and items.
- **Socket.IO** handles everything live: bids, timers and host actions.
- **The server is the authority.** It identifies users from their token and checks every bid.

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, Three.js, Socket.IO client |
| Backend | Node.js, Express 5, TypeScript, Socket.IO 4 |
| Database | MongoDB with Mongoose 9 |
| Security | JSON Web Tokens, bcrypt |

## 🚀 Getting started

### Prerequisites

- Node.js **20.19** or newer
- A MongoDB database (local or Atlas)

### Installation

```bash
git clone https://github.com/mayank-gariya/AuctionGame.git
cd AuctionGame
npm run setup
```

### Environment variables

Copy `.env.example` to `.env`, then fill it in.

| Variable | Required | Default | Purpose |
|---|:---:|---|---|
| `MONGO_URI` | ✅ | none | MongoDB connection string |
| `PORT` | | `8000` | Backend port |
| `CLIENT_ORIGIN` | | `http://localhost:5173` | Allowed frontend address |
| `JWT_ACCESS_SECRET` | Production | generated if empty | Signs access tokens |
| `JWT_REFRESH_SECRET` | Production | generated if empty | Signs refresh tokens |

> ⚠️ Never commit your `.env` file.

### Run in development

```bash
npm run dev             # terminal 1: backend
npm run dev:frontend    # terminal 2: frontend
```

Open **http://localhost:5173**. To test a host and a bidder on one computer, use a normal window and a private window.

### Build for production

```bash
npm run build
NODE_ENV=production npm start
```

The server then serves the built app on port 8000. Use HTTPS, set `CLIENT_ORIGIN` to your site address and set both JWT secrets.

## 🎮 How to play

1. **Sign up** and sign in.
2. **Host:** create a room, pick a character and share the Auction ID.
3. **Bidders:** join with the ID. A room has 10 seats, one reserved for the host.
4. **Host:** add items before the first one starts, then press **Start**.
5. **Bid!** When the timer ends or the host presses **Sold**, the highest bidder wins.
6. **End auction** closes the room for everyone.

## 📡 API reference

Base path: `/api`

| Method | Endpoint | Login | Description |
|---|---|:---:|---|
| POST | `/auth/signup` | | Create an account |
| POST | `/auth/signin` | | Sign in |
| POST | `/auth/refresh` | cookie | Renew the access token |
| POST | `/auth/logout` | cookie | Sign out |
| POST | `/rooms` | ✅ | Create a room |
| POST | `/rooms/join/:roomId` | ✅ | Join a room |
| GET | `/rooms/:roomId` | ✅ | Room details |
| POST | `/rooms/:roomId/items` | ✅ | Add an item (host) |
| GET | `/rooms/:roomId/items` | ✅ | List items |

## 🔌 Socket events

<details>
<summary><b>Client to server</b></summary>

| Event | Who | Purpose |
|---|---|---|
| `join-auction` | Anyone | Enter the live room |
| `place-bid` | Bidder | Place a bid |
| `item_status_update` | Host | Start, pause or close an item |
| `sell_item` | Host | Sell to the highest bidder |
| `set_timer_duration` | Host | Change the timer length |
| `next-auction-item` | Host | Select the next item |
| `end_auction` | Host | End the auction |

</details>

<details>
<summary><b>Server to client</b></summary>

| Event | Meaning |
|---|---|
| `user_joined_broadcast` / `user_left_broadcast` | Seats changed |
| `bid_update` | New highest bid |
| `auction_timer_start` / `auction_timer_end` | Countdown state |
| `auction_winner` | Item result |
| `queue_updated` | Item queue or status changed |
| `next_item_selected` | New item on the table |
| `timer_duration_updated` | Timer length changed |
| `auction_ended` | Room closed |
| `join_rejected`, `bid_rejected`, `status_update_rejected`, `next_item_rejected`, `timer_duration_rejected` | Request refused, with a reason |

</details>

## 📂 Project structure

```text
├── src/                  # Backend
│   ├── config/           # Environment and database
│   ├── controllers/      # Auth and room logic
│   ├── middleware/       # Authentication and security
│   ├── models/           # Mongoose schemas
│   ├── routes/           # REST routes
│   ├── sockets/          # Live auction events
│   └── utils/            # Validation, seats, room lock
├── frontend/src/         # React app
│   ├── api/  socket/     # Server communication
│   ├── components/       # UI building blocks
│   ├── context/  hooks/  # Shared state and logic
│   └── pages/            # Screens
└── docs/                 # README images
```

## 🔐 Security

- Passwords are hashed with bcrypt.
- Access tokens last 15 minutes and refresh tokens 7 days.
- Room routes and sockets require a valid token.
- Input is validated on both frontend and backend.
- Sign-in, API and socket requests are rate limited.

## ⚠️ Known limitations

- Timers and rate limits live in server memory, so run a single server instance.
- After a restart, running items are paused and restart with a full timer.
- Signing in on a second device stops the first from renewing its session.
- The sample auctions on the home page are demonstration data.

## 🗺 Roadmap

- [ ] Item image uploads
- [ ] Auction history
- [ ] Persistent timers
- [ ] Automated tests in the repository

## 👤 Author

**Mayank Gariya** · [@mayank-gariya](https://github.com/mayank-gariya)

---

<div align="center">

⭐ **If you like this project, give it a star!**

</div>
