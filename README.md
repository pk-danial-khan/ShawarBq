<div align="center">
  <h1>🔥 ShawarBQ</h1>
  <p><strong>Beyond the Basic Bite</strong></p>
  <p>A production-grade, commission-free online food ordering system built for a real restaurant in Bahria Town Lahore, Pakistan.</p>

  <a href="https://shawar-bq.vercel.app" target="_blank"><img src="https://img.shields.io/badge/Live%20App-shawar--bq.vercel.app-FFB300?style=for-the-badge&logo=vercel&logoColor=black"/></a>
  <a href="https://shawar-bq-admin.vercel.app" target="_blank"><img src="https://img.shields.io/badge/Admin%20Dashboard-Live-1A1A1A?style=for-the-badge&logo=vercel&logoColor=FFB300"/></a>
  <img src="https://img.shields.io/badge/Status-Production-22c55e?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Version-1.0.0-FFB300?style=for-the-badge"/>
</div>

---

## 📖 Overview

ShawarBQ replaces telephone and walk-in-only orders with a full digital ordering system — **owned entirely by the restaurant, with zero commission fees**. Customers can browse the live menu, build a cart, and place delivery or pickup orders without creating an account. The restaurant owner gets a real-time admin dashboard to manage every order from a browser.

### 🏗️ Architecture at a Glance

```
┌─────────────────────┐    ┌─────────────────────┐
│   Customer App      │    │   Admin Dashboard   │
│  (Expo React        │    │   (Vite + React)    │
│   Native Web / PWA) │    │                     │
└────────┬────────────┘    └──────────┬──────────┘
         │                            │
         └──────────┬─────────────────┘
                    ▼
         ┌──────────────────┐
         │  Firebase Backend │
         │  ┌─────────────┐ │
         │  │  Firestore  │ │   ◄── Real-time DB
         │  │  Auth       │ │   ◄── User Auth
         │  │  Storage    │ │   ◄── Image CDN
         │  └─────────────┘ │
         └────────┬─────────┘
                  │
         ┌────────▼─────────┐
         │  Cloud Functions  │
         │  createOrder()    │   ◄── Secure order creation
         │  trackOrder()     │   ◄── Guest order tracking
         │  notifyNewOrder() │   ◄── Admin FCM push
         └──────────────────┘
```

---

## ✨ Features

### 🛒 Customer App
- **Real-time menu** — Firestore-powered, updates instantly when admin changes items
- **10 food categories** — Shawarma, BBQ Shawarma, Bar-B-Q, Burgers, Fries, Special Items, Beverages, Tandoor, Sides, Extras
- **Weight-based pricing** — 1KG and ½KG options for BBQ items
- **Guest checkout** — No account required. Name + phone is all you need
- **Delivery & Pickup** — Zone-based delivery fee calculation for Bahria Town
- **Real-time order tracking** — Live status updates without page refresh
- **6-character order code** — Track any order as a guest from the Home screen
- **Order history** — Full history for registered users in the Orders tab
- **Cancellation popups** — Cancelled orders show the admin's reason, not a dead page
- **Cart persistence** — Cart survives browser refreshes (AsyncStorage)
- **PWA-ready** — Works on all browsers; installable on mobile

### 🖥️ Admin Dashboard
- **Real-time order feed** — New orders appear instantly (Firestore onSnapshot)
- **Status management** — Advance orders: Pending → Preparing → Out for Delivery → Delivered
- **Cancel with reason** — Mandatory cancellation reason; customer sees it when tracking
- **Filter & Search** — Filter by status; search orders by customer phone number
- **Push notifications** — FCM alerts on admin's browser for every new order
- **Print receipts** — Kitchen slip and customer slip print modes
- **Menu management** — Add/edit/delete items with image uploads
- **Store toggle** — Instantly disable/re-enable ordering across the entire app
- **Dark & light mode** — Persisted in localStorage
- **Analytics** — 7-day revenue chart, total orders, avg order value

---

## 🔒 Security Model

| Threat | Defence |
|--------|---------|
| **Privilege escalation** | Firestore rules block `isAdmin` field on all client writes |
| **Price manipulation** | `createOrder` CF ignores client prices; re-fetches from DB |
| **Order list scraping** | `allow list` restricted to admins + authenticated owners |
| **Unauthorized storage write** | Storage rules locked to hardcoded admin UID |
| **API key abuse** | Google Cloud HTTP referrer restriction to Vercel domains |
| **Non-admin admin access** | Post-auth `isAdmin` Firestore check; session terminated if false |
| **Direct order creation** | `allow create: if false` — Cloud Function is the only path |
| **CF input attacks** | All functions validate inputs; HttpsError for all bad states |

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Customer App** | React Native (Expo) | ~57.0 |
| **Routing** | Expo Router | ~57.0 |
| **Admin Dashboard** | Vite + React | 8.2 / 19.2 |
| **Admin Styling** | Tailwind CSS | 4.3 |
| **Language** | TypeScript | ~6.0 |
| **Auth** | Firebase Auth | 12.x |
| **Database** | Cloud Firestore | 12.x |
| **Storage** | Firebase Storage | 12.x |
| **Backend Logic** | Cloud Functions (Node.js 20) | 4.9.0 |
| **Push Notifications** | Firebase Cloud Messaging | 12.x |
| **Charts** | Recharts | 3.10 |
| **Deployment** | Vercel | — |
| **CI/CD** | GitHub → Vercel auto-deploy | — |

---

## 📁 Project Structure

```
ShawarBQ/
├── app/                          # Customer-facing PWA (Expo React Native)
│   ├── app/
│   │   ├── (tabs)/               # Tab screens: Home, Menu, Cart, Orders, Profile
│   │   ├── (auth)/               # Login & Register screens
│   │   ├── checkout.tsx          # Checkout screen (calls createOrder CF)
│   │   ├── track.tsx             # Track Order screen (calls trackOrder CF)
│   │   ├── order-confirmation.tsx
│   │   └── order/[id].tsx        # Real-time order details
│   ├── components/               # Reusable UI: MenuItemCard, StatusTracker, etc.
│   ├── context/                  # CartContext, AuthContext, OrderTypeContext
│   ├── constants/                # Menu data, brand config
│   ├── firebase/                 # Firebase config & Functions instance
│   ├── theme/                    # Color system & theme provider
│   └── firestore.rules           # Firestore security rules
│
├── admin/                        # Admin Dashboard (Vite + React)
│   └── src/
│       ├── pages/
│       │   ├── Orders.tsx         # Real-time order management
│       │   ├── Menu.tsx           # Menu CRUD + image upload
│       │   ├── Analytics.tsx      # 7-day revenue charts
│       │   └── Login.tsx          # Admin auth + isAdmin check
│       ├── context/               # AuthContext for admin
│       └── firebase/              # Firebase config
│
├── functions/                    # Firebase Cloud Functions (Node.js)
│   └── index.js                  # createOrder, trackOrder, notifyNewOrder
│
├── storage.rules                 # Firebase Storage security rules
├── firestore.rules               # (also in app/ — symlinked via firebase.json)
├── firebase.json                 # Firebase project config
├── documentation/                # Project documentation
│   └── ShawarBQ_Documentation.docx
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Firebase CLI (`npm install -g firebase-tools`)
- A Firebase project with Firestore, Auth, Storage, and Functions enabled

### 1. Clone the repo
```bash
git clone https://github.com/notdanialeshtiaq/ShawarBq.git
cd ShawarBq
```

### 2. Set up environment variables

**Customer App** (`app/.env`):
```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

**Admin Dashboard** (`admin/.env`):
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Run the Customer App
```bash
cd app
npm install
npx expo start --web
```

### 4. Run the Admin Dashboard
```bash
cd admin
npm install
npm run dev
```

### 5. Deploy Cloud Functions
```bash
# From project root
npx firebase-tools deploy --only functions,firestore:rules,storage
```

### 6. Set up Admin Account
1. Register a user in the app
2. In Firebase Console → Firestore → users collection
3. Find the user's document and add the field: `isAdmin: true` (boolean)

---

## 🔑 Firestore Security Rules Overview

```js
// Orders: no client writes; guests can get by doc ID; lists restricted
match /orders/{orderId} {
  allow create: if false;          // Cloud Function only
  allow get: if true;              // Guests with the 20-char ID (from CF)
  allow list: if isAdmin() || isOwner();  // Only admin or user's own orders
  allow update, delete: if isAdmin();
}

// Users: block isAdmin escalation
match /users/{userId} {
  allow create: if !('isAdmin' in request.resource.data);
  allow update: if !request.resource.data.diff(resource.data).affectedKeys().hasAny(['isAdmin']);
}
```

---

## 📦 Deployment

Both portals are deployed on **Vercel** with automatic deployments triggered on every push to `main`.

| Portal | URL | Vercel Project |
|--------|-----|----------------|
| Customer App | https://shawar-bq.vercel.app | `shawar-bq` |
| Admin Dashboard | https://shawar-bq-admin.vercel.app | `shawar-bq-admin` |

Cloud Functions are deployed to **Google Cloud (us-central1)** via Firebase CLI.

---

## 📊 Firestore Collections

| Collection | Description |
|-----------|-------------|
| `orders` | All customer orders with full details, status, items, and pricing |
| `menuItems` | Restaurant menu items with prices, categories, images |
| `users` | Customer profiles; `isAdmin` flag for access control |
| `settings/store` | `acceptingOrders` boolean — real-time store toggle |
| `settings/adminTokens` | FCM tokens for admin push notifications |

---

## ⚠️ Important Maintenance Notes

> **Cloud Functions Deprecation** — Node.js 20 (1st Gen) is scheduled for decommission on **30 October 2026**. Upgrade to Node.js 22 / 2nd Gen Cloud Functions before that date to avoid service interruption.

> **Admin UID in Storage Rules** — The admin Firebase UID is hardcoded in `storage.rules`. If you change the admin account, update the UID and redeploy storage rules.

---

## 📄 Documentation

Full technical documentation is available in [`documentation/ShawarBQ_Documentation.docx`](./documentation/ShawarBQ_Documentation.docx), including:
- Software Requirements Specification (SRS)
- Use Case Analysis (5 use cases)
- System Design (Architecture, ERD, DFD, Sequence, Class, Activity, State diagrams)
- Security Architecture
- Full Test Cases (47 test cases across 4 categories)
- User Manual

---

## 👨‍💻 Author

**Danial Khan**
- GitHub: [@notdanialeshtiaq](https://github.com/notdanialeshtiaq)

---

## 📜 License

This project is private and proprietary. All rights reserved © 2026 ShawarBQ / Danial Khan.
