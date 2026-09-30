# Comprehensive Software Documentation: ShawarBQ Platform

## 1. Introduction to the Problem
The food service industry is increasingly dependent on fast, reliable digital ordering systems. Traditional methods involving phone calls or physical queues introduce friction, errors in order processing, and long waiting times. Specifically, for a fast-casual dining establishment specializing in Shawarma and Bar-B-Q, handling dynamic menu items (such as weight-based BBQ pricing) and managing both delivery and pickup logistics manually is inefficient. 

**ShawarBQ** solves this problem by providing a modern, cross-platform digital ecosystem. It digitizes the entire ordering process, offering an intuitive UI for customers to browse dynamic menus, select weight-specific items, and track their orders in real-time. It simultaneously provides a backend mechanism for the restaurant administration to process these orders seamlessly.

---

## 2. Software Requirement Specification (SRS)

### 2.1 Purpose & Scope
The application serves as a universal ordering platform (Web, iOS, Android) that handles real-time menu browsing, cart management, checkout, and order tracking without forcing users to create an account. 

### 2.2 Functional Requirements
- **FR1 - Menu System:** The system shall display categorized menu items, specifically supporting dynamic weight pricing (e.g., 1KG vs. ½KG) for Bar-B-Q items.
- **FR2 - Cart Management:** Users shall be able to add, modify quantities, and clear items from their cart. The system shall calculate subtotals in real-time.
- **FR3 - Checkout Process:** The system shall support both 'Delivery' and 'Pickup' order types, capturing necessary customer details (Name, Phone, Address).
- **FR4 - Order Tracking:** The system shall generate a unique 6-character `orderCode` for every order. Customers shall track order statuses via this code.
- **FR5 - Admin Privileges:** Designated admin users shall be able to modify menu items, accept/reject orders, and toggle store availability.

### 2.3 Non-Functional Requirements
- **NFR1 - Platform Independence:** Must operate as a responsive Web app and a native mobile app from a single codebase using Expo/React Native.
- **NFR2 - Real-Time Performance:** Data synchronization (orders, menu availability) must reflect on clients in under 2 seconds leveraging Firestore WebSockets.
- **NFR3 - Security:** Access to Firestore documents must be rigorously controlled via Firestore Security Rules, ensuring users cannot manipulate pricing or access others' orders.

---

## 3. Use Case Analysis

### 3.1 Actors & Responsibilities
1. **Customer (Guest/Authenticated):** The primary end-user who interacts with the menu, manages the cart, and tracks order fulfillment.
2. **Administrator (Store Owner):** The managerial user responsible for maintaining the digital menu and processing incoming orders.

### 3.2 Use Case Diagram
*To view PlantUML diagrams, paste the code blocks into [PlantText](https://www.planttext.com) or [PlantUML Web Server](http://www.plantuml.com/plantuml/uml/).*

```plantuml
@startuml
skinparam DefaultFontName Arial
skinparam RoundCorner 10
skinparam Shadowing false
skinparam ArrowColor #D4AF37
skinparam BorderColor #333333
skinparam BackgroundColor #FFFFFF
skinparam ActorBackgroundColor #FAFAFA
skinparam ActorBorderColor #D4AF37
skinparam UsecaseBackgroundColor #FFFFFF
skinparam UsecaseBorderColor #333333
skinparam PackageBorderColor #D4AF37

left to right direction
skinparam packageStyle rectangle

actor Customer
actor Admin

package "ShawarBQ Platform" {
  usecase "Browse Menu" as UC1
  usecase "Select Item Weight" as UC2
  usecase "Manage Cart" as UC3
  usecase "Checkout (Pickup/Delivery)" as UC4
  usecase "Track Order" as UC5
  usecase "Manage Menu Items" as UC6
  usecase "Update Order Status" as UC7
  usecase "Toggle Store Status" as UC8
}

Customer --> UC1
Customer --> UC2
Customer --> UC3
Customer --> UC4
Customer --> UC5

Admin --> UC6
Admin --> UC7
Admin --> UC8
@enduml
```

---

## 4. System Design & Architecture

### 4.1 System Architecture Diagram
The architecture relies on React Native (Expo Router) for the client-side UI and Firebase (Firestore, Auth) for a serverless backend.

```plantuml
@startuml
skinparam DefaultFontName Arial
skinparam RoundCorner 10
skinparam Shadowing false
skinparam ArrowColor #D4AF37
skinparam BorderColor #333333
skinparam BackgroundColor #FFFFFF
skinparam NodeBackgroundColor #FFFFFF
skinparam NodeBorderColor #333333
skinparam CloudBackgroundColor #F8F9FA
skinparam CloudBorderColor #D4AF37
skinparam ComponentBackgroundColor #FFFFFF

node "Client Application" {
  [React Native / Expo App] as app
  note right of app : Runs natively on iOS, Android, and Web
}

cloud "Firebase Backend Services" {
  [Firestore NoSQL Database] as db
  [Firebase Authentication] as auth
}

cloud "Expo Services" {
  [Push Notification Service] as expoPush
}

app --> db : Real-time Snapshot listeners & Document Writes
app --> auth : User Sign-in & JWT Token Validation
app --> expoPush : Request/Send Device Push Tokens
@enduml
```

### 4.2 Entity Relationship Diagram (ERD) / Database Schema
The Firestore NoSQL database is structured around denormalized collections to optimize for fast reads.

```plantuml
@startuml
skinparam DefaultFontName Arial
skinparam RoundCorner 10
skinparam Shadowing false
skinparam ArrowColor #D4AF37
skinparam BorderColor #333333
skinparam ClassBackgroundColor #FFFFFF
skinparam ClassBorderColor #D4AF37
skinparam ClassHeaderBackgroundColor #F8F9FA

entity "USERS" as users {
  *uid : string <<PK>>
  --
  email : string
  displayName : string
  isAdmin : boolean
}

entity "ORDERS" as orders {
  *orderId : string <<PK>>
  --
  orderCode : string
  userId : string <<FK>>
  guestName : string
  guestPhone : string
  orderType : string (delivery/pickup)
  address : string
  zone : string
  subtotal : number
  deliveryFee : number
  notes : string
  status : string (pending/preparing/delivered)
  createdAt : timestamp
  pushToken : string
}

entity "ORDER_ITEMS (Embedded Array)" as order_items {
  *itemId : string
  --
  name : string
  qty : number
  price : number
}

entity "MENU_ITEMS" as menu_items {
  *itemId : string <<PK>>
  --
  category : string
  name : string
  description : string
  price : number
  priceKg : number
  priceHalfKg : number
  isPopular : boolean
  available : boolean
}

orders ||--|{ order_items : "contains"
users ||--o{ orders : "places"
@enduml
```

### 4.3 Sequence Diagram: Checkout Flow

```plantuml
@startuml
skinparam DefaultFontName Arial
skinparam RoundCorner 10
skinparam Shadowing false
skinparam ArrowColor #D4AF37
skinparam ParticipantBorderColor #333333
skinparam ParticipantBackgroundColor #F8F9FA
skinparam DatabaseBackgroundColor #FFFFFF
skinparam DatabaseBorderColor #D4AF37
skinparam ActorBackgroundColor #FAFAFA
skinparam ActorBorderColor #D4AF37
skinparam SequenceLifeLineBorderColor #333333
skinparam SequenceLifeLineBackgroundColor #F8F9FA

actor Customer
participant "Client UI" as App
database "Firestore DB" as DB
participant "Admin Portal" as Admin

Customer -> App: Add items to Cart
Customer -> App: Fill Checkout Details (Name, Phone)
Customer -> App: Submit Order
activate App
App -> DB: addDoc(orders collection, OrderData payload)
activate DB
DB --> App: Success (Returns generated orderId)
deactivate DB
App -> App: Parse orderId to generate 6-char orderCode
App --> Customer: Redirect to Order Confirmation Screen
deactivate App

DB -> Admin: Trigger Real-time Snapshot Update
activate Admin
Admin -> Admin: Render new incoming order notification
deactivate Admin
@enduml
```

---

## 5. Software Testing

Comprehensive testing was conducted to ensure UI stability, cross-platform compatibility, and backend security. Below are the detailed test cases.

### Test Case 1: Dynamic Weight Selection (BBQ Items)
| Field | Description |
|---|---|
| **Test Case ID** | TC-01 |
| **Module** | Home & Menu Screen |
| **Preconditions** | User is viewing a Bar-B-Q category item that has `priceKg` and `priceHalfKg` defined. |
| **Test Steps** | 1. Tap on the '½KG' option on the Price Tag.<br>2. Observe the UI highlight with a gold vertical bar.<br>3. Tap 'Add to Cart'. |
| **Expected Result** | The unit price updates immediately upon selection. The item is added to the cart explicitly labeled with "(½KG)" and the corresponding adjusted price. |
| **Actual Result** | Works as expected. Gold vertical indicator applies securely. |
| **Status** | **PASS** |

### Test Case 2: Web Cart Clearance (Platform Specific)
| Field | Description |
|---|---|
| **Test Case ID** | TC-02 |
| **Module** | Cart Screen |
| **Preconditions** | User is accessing the application via a Web Browser and has items in the cart. |
| **Test Steps** | 1. Navigate to the Cart tab.<br>2. Click the 'Clear' button in the top right. |
| **Expected Result** | Since React Native's `Alert.alert` is unreliable on standard web browsers, the system must detect the platform and fallback to standard browser `window.confirm`. Upon confirmation, the cart state resets entirely. |
| **Actual Result** | Browser confirm dialog triggers successfully; cart resets to 0. |
| **Status** | **PASS** |

### Test Case 3: Firestore Security Constraints
| Field | Description |
|---|---|
| **Test Case ID** | TC-03 |
| **Module** | Database Security Rules |
| **Preconditions** | An unauthenticated (guest) user attempts to write to the `menuItems` collection. |
| **Test Steps** | 1. Attempt an unauthorized `setDoc` or `updateDoc` operation against the `menuItems` collection from the client. |
| **Expected Result** | Operation is denied. `firestore.rules` blocks the transaction yielding a `permission-denied` error, as only authenticated admins can mutate menu data. |
| **Actual Result** | Firebase immediately rejects the payload. |
| **Status** | **PASS** |

### Test Case 4: Initial UI Load & Modal Management
| Field | Description |
|---|---|
| **Test Case ID** | TC-04 |
| **Module** | Splash Screen & Global Modals |
| **Preconditions** | User launches the app for the very first time. |
| **Test Steps** | 1. Open the application URL.<br>2. Observe the loading sequence. |
| **Expected Result** | The splash screen logo fades out smoothly over 450ms. Only *after* the splash screen completely unmounts (delayed by 600ms-1250ms), the `OrderTypePicker` modal should slide in, preventing ugly UI overlaps. |
| **Actual Result** | Modal triggers cleanly exactly 1250ms after readiness, preventing Z-index collision. |
| **Status** | **PASS** |

---

## 6. Tools and Techniques
- **Framework:** React Native combined with Expo for universal cross-platform deployment.
- **Routing & Navigation:** Expo Router for file-based routing and deep-linking support on mobile.
- **Backend Infrastructure:** Google Firebase (Firestore NoSQL, Firebase Auth).
- **Design System:** Native StyleSheet combined with a custom dynamic theme context (Dark/Light adaptability).
- **Alerts & Toasts:** `react-native-toast-message` for customizable, animated transient notifications.
- **Version Control & CI/CD:** Git, GitHub, and automated branch deployments via Vercel for the web application.

---

## 7. Summary and Conclusion
ShawarBQ serves as a prime example of a robust, serverless application tailored for the food service sector. By adhering to modern architecture standards, the platform guarantees a frictionless user experience characterized by real-time updates and highly responsive UI components. 

Rigorous debugging and refinement—ranging from rectifying specific web-based layout bugs (e.g., focus outlines, modal overlays) to securing the database logic against unauthorized access—have culminated in a highly secure, maintainable, and scalable solution. The system stands ready for production deployment, poised to streamline restaurant operations significantly.

---

## 8. User Manual

### 8.1 Onboarding and Selecting Order Type
1. **Launch:** Upon visiting the application link or opening the app, wait for the ShawarBQ splash screen to finish its sequence.
2. **Delivery or Pickup:** You will be prompted to select how you would like to order. Tap either "Delivery" or "Pickup". (You can change this later from the top-right navigation pill).

### 8.2 Exploring the Menu & Cart
1. **Navigating Categories:** Use the pill-shaped tabs on the Menu page to filter items (e.g., Tandoor, Beverages, Bar-B-Q).
2. **Selecting Weight Options:** For BBQ items, you will see `1KG` and `½KG` buttons next to the price. Tap your desired size. A vertical gold line will indicate your active selection.
3. **Adding Items:** Tap the red `Add to Cart` button. A brief, 1.5-second notification toast will slide in to confirm the item was added.
4. **Cart Management:** Tap the `Cart` tab at the bottom to review your bucket. You can increase/decrease quantities using the `+` and `-` buttons or hit "Clear" to restart.

### 8.3 Checkout & Tracking
1. **Placing Order:** Hit `Checkout` inside the Cart. Fill out your Name and Phone Number. If you selected Delivery, provide your full Address.
2. **Confirmation:** Tap Submit. The system will securely log your order and provide you with a **6-Character Order Code** (e.g., X9F2A1).
3. **Live Tracking:** Navigate to the `Orders` tab (or click `Track Order` from the home screen) and input your code. You will see a real-time status indicating if your food is *Pending*, *Preparing*, or *Delivered*.
