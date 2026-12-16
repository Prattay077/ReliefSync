<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/banner-mobile.svg">
    <img src="assets/banner.svg" width="100%" alt="ReliefSync. The right help to the right shelter, in sync. Donations, requests, medical teams and volunteers travel across a contour map and reach the shelters at the same moment.">
  </picture>
</p>

<p align="center">
  A disaster relief management system for shelters, families, supplies and the people who run them.<br>
  <a href="#getting-started">Run it</a> ·
  <a href="#screenshots">See it</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#database-design">Database</a> ·
  <a href="Documentation/README.md">Project report</a>
</p>

## Overview

After a flood or a cyclone, the same facts live in five different notebooks. One person knows which shelter is full. Another knows how much rice is left. A third has approved a request that nobody has sent. Families wait while those notebooks are compared.

ReliefSync puts those facts in one database and gives each role its own way in. Admit a family and the shelter's free places go down. Dispatch supplies and the shelter's stock, the request and the stock history change together, or not at all.

| Role | What they do here |
| :-- | :-- |
| **Admin** | Runs the whole system: accounts, shelters, medical teams, approvals and the audit log |
| **Shelter Manager** | Registers families and looks after admissions, stock and relief requests for their own shelter |
| **Relief Manager** | Approves requests, dispatches supplies and receives donations |
| **Volunteer** | Sees their assigned shelter and tasks, and reports low stock |
| **Donor** | Offers donations and follows what happened to them |

<img src="assets/dividers/features.svg" width="100%" alt="">

## Features

<table>
<tr>
<td width="50%" valign="top">

**Families and admissions**

Register a family and its members, admit it to a shelter, discharge it later. A family can have only one active stay, and a full shelter refuses new arrivals.

</td>
<td width="50%" valign="top">

**Shelters**

Capacity, live occupancy and status for every shelter. Managers work only with the shelters assigned to them.

</td>
</tr>
<tr>
<td valign="top">

**Inventory**

Stock per shelter and item, with reorder levels. Every movement is written to a ledger with the balance after it.

</td>
<td valign="top">

**Relief requests**

A request can list several items. It moves from requested to approved to delivered, and can be delivered in parts.

</td>
</tr>
<tr>
<td valign="top">

**Distributions**

Dispatching takes the stock out, updates each requested line and sets the request status in a single transaction.

</td>
<td valign="top">

**Donations**

Donors offer items to a shelter. When a Relief Manager or Admin receives them, they are added to that shelter's stock.

</td>
</tr>
<tr>
<td valign="top">

**Volunteers**

Sign-up with admin approval, skills, shelter assignments, and low-stock reports that go straight to the shelter's manager.

</td>
<td valign="top">

**Medical support**

Cases are assigned to a team or a volunteer. A team with five open cases is marked busy and takes no more.

</td>
</tr>
</table>

Around these sit role-based dashboards, a notification feed, search and CSV export on tables, a <kbd>Ctrl</kbd> <kbd>K</kbd> command palette, and an account-closing process that keeps past records intact.

<details>
<summary><b>Who can do what</b></summary>

<br>

| | Admin | Shelter Manager | Relief Manager | Volunteer | Donor |
| :-- | :-: | :-: | :-: | :-: | :-: |
| Users and shelters | Manage | View shelters | View shelters | – | – |
| Families | Manage | Register, view | View | View at assigned shelter | – |
| Admissions | Manage | Own shelter | View | – | – |
| Inventory | Manage | Own shelter | Manage | View at assigned shelter | – |
| Low-stock reports | – | Acknowledge | – | Send | – |
| Relief requests | Manage | Create for own shelter | Approve, cancel | – | – |
| Distributions | Dispatch | View own shelter | Dispatch | – | – |
| Donations | Receive | View own shelter | Receive | – | Create, view own |
| Volunteers | Approve, assign | – | View, assign | Own profile and tasks | – |
| Medical support | Manage | Create, view | Manage | – | – |
| Audit log | View | – | – | – | – |

</details>

<img src="assets/dividers/architecture.svg" width="100%" alt="">

## Architecture

The browser never talks to the database. Apart from sign-in, sign-up and a few public lists such as shelters, every request carries a signed token, and the server checks who is asking, what their role allows and which shelter they belong to before a query runs.

```mermaid
flowchart TB
    subgraph Browser["Browser, port 3000"]
        direction LR
        UI["React pages<br/>one workspace per role"] --> AX["Axios services<br/>attach the token"]
    end
    subgraph Server["Express API, port 5000"]
        direction LR
        AUTH["Token check<br/>is the account active?"] --> ROLE["Role check"] --> CTRL["Controllers<br/>shelter scope and rules"]
    end
    subgraph Data["MySQL or MariaDB, port 3306"]
        direction LR
        TX[("Tables and views")] --> TR["Trigger writes an audit<br/>row for each admission"]
    end
    Browser -- "JSON over /api" --> Server
    Server -- "parameterised SQL in transactions" --> Data

    classDef web fill:#0F766E,stroke:#22D3EE,color:#F8FAFC
    classDef api fill:#0B1220,stroke:#22D3EE,color:#F8FAFC
    classDef db fill:#FF7A59,stroke:#0B1220,color:#0B1220
    class UI,AX web
    class AUTH,ROLE,CTRL api
    class TX,TR db
```

How a request for supplies reaches a shelter:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> REQUESTED: Shelter Manager asks
    REQUESTED --> APPROVED: Relief Manager approves
    APPROVED --> PARTIALLY_DELIVERED: some items sent
    APPROVED --> DELIVERED: everything sent
    PARTIALLY_DELIVERED --> DELIVERED: the rest sent
    REQUESTED --> CANCELLED
    APPROVED --> CANCELLED
    DELIVERED --> [*]
    CANCELLED --> [*]
```

```text
backend/        Express API: routes, controllers, middleware, utils
frontend/       React app: pages, components, hooks, services, styles
database/       Schema with demo data, and two migrations
Documentation/  Course report, proposal and final slides
assets/         Banner, dividers and screenshots used on this page
```

<img src="assets/dividers/database.svg" width="100%" alt="">

## Database design

The schema has **36 tables, 2 views, 53 foreign keys and 1 trigger**. The diagram shows the tables that carry the main flow.

```mermaid
erDiagram
    families ||--|{ family_members : "includes"
    families ||--o{ shelter_admissions : "stays"
    shelters ||--o{ shelter_admissions : "hosts"
    shelters ||--o{ shelter_inventory : "stores"
    items ||--o{ shelter_inventory : ""
    shelter_inventory ||--o{ inventory_transactions : "ledger"
    shelters ||--o{ relief_requests : "asks for"
    relief_requests ||--|{ relief_request_items : "lists"
    items ||--o{ relief_request_items : ""
    relief_requests ||--o{ distributions : "answered by"
    distributions ||--|{ distribution_items : "contains"
    relief_request_items ||--o{ distribution_items : "fulfils"
    donors ||--o{ donations : "gives"
    donations ||--|{ donation_items : "contains"
    shelters ||--o{ donations : "receives"

    shelters {
        int shelter_id PK
        varchar shelter_code UK
        int total_capacity
        int current_occupancy
        enum operational_status
    }
    shelter_admissions {
        int admission_id PK
        int family_id FK
        int shelter_id FK
        int admitted_member_count
        enum status
    }
    shelter_inventory {
        int inventory_id PK
        int shelter_id FK
        int item_id FK
        int quantity
        int reorder_level
    }
    relief_requests {
        int request_id PK
        varchar request_code UK
        int shelter_id FK
        enum priority
        enum status
    }
    relief_request_items {
        int request_item_id PK
        int request_id FK
        int item_id FK
        int requested_qty
        int fulfilled_qty
    }
```

<details>
<summary><b>All tables by area</b></summary>

<br>

| Area | Tables |
| :-- | :-- |
| People and access | `users` `roles` `account_deletion_requests` `audit_logs` `shelter_managers` |
| Families | `families` `family_members` `shelter_admissions` `special_need_types`* `member_special_needs`* |
| Shelters and disasters | `shelters` `facilities`* `shelter_facilities`* `disasters` `disaster_areas`* `emergency_registrations` |
| Stock | `items` `item_categories` `shelter_inventory` `inventory_transactions` `inventory_stock_reports` |
| Requests and deliveries | `relief_requests` `relief_request_items` `distributions` `distribution_items` |
| Donations | `donors` `donations` `donation_items` |
| Volunteers | `volunteers` `skills` `volunteer_skills` `assignments` |
| Medical | `medical_teams` `medical_requests` `medical_assignments` |
| Offline entry | `offline_sync_queue` |
| Views | `vw_shelter_capacity` `medical_support_view`* |

\* Designed and created, but not used by the application yet.

</details>

## Tech stack

| Layer | Built with |
| :-- | :-- |
| **Interface** | ![React 19](https://img.shields.io/badge/React_19-0B1220?style=flat-square&logo=react&logoColor=22D3EE) ![React Router 7](https://img.shields.io/badge/React_Router_7-0B1220?style=flat-square&logo=reactrouter&logoColor=22D3EE) ![Vite 8](https://img.shields.io/badge/Vite_8-0B1220?style=flat-square&logo=vite&logoColor=22D3EE) Framer Motion, Axios, Lucide icons, hand-written CSS |
| **API** | ![Node.js](https://img.shields.io/badge/Node.js-0F766E?style=flat-square&logo=nodedotjs&logoColor=F8FAFC) ![Express 5](https://img.shields.io/badge/Express_5-0F766E?style=flat-square&logo=express&logoColor=F8FAFC) JSON Web Tokens, bcrypt |
| **Data** | ![MySQL](https://img.shields.io/badge/MySQL-FF7A59?style=flat-square&logo=mysql&logoColor=0B1220) ![MariaDB](https://img.shields.io/badge/MariaDB-FF7A59?style=flat-square&logo=mariadb&logoColor=0B1220) `mysql2` connection pool |
| **Checks** | ESLint |

<img src="assets/dividers/setup.svg" width="100%" alt="">

## Getting started

You need [Node.js](https://nodejs.org) 20.19+, 22.13+ or 24+, and a MySQL or MariaDB server. [XAMPP](https://www.apachefriends.org) is the easiest way to get one on Windows.

**1. Get the code**

```bash
git clone https://github.com/Prattay077/ReliefSync.git
cd ReliefSync
```

**2. Create the database**

Start MySQL in XAMPP, open <http://localhost/phpmyadmin> and import these three files in order. The first one creates the `reliefsync` database. Select that database before you import the other two.

```text
database/reliefsync.sql
database/27_inventory_stock_reports.sql
database/29_account_deletion_requests.sql
```

**3. Start the API**

```bash
cd backend
copy .env.example .env
npm install
npm start
```

On macOS or Linux use `cp` instead of `copy`. The defaults suit XAMPP. If your MySQL has a password, put it in `.env`. Open <http://localhost:5000> and you should see `ReliefSync Backend Running`.

**4. Start the website** in a second terminal, from the project folder

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000> and sign in with a demo account:

| Role | Email | Password |
| :-- | :-- | :-- |
| Admin | `admin@reliefsync.com` | `Admin@123` |
| Shelter Manager | `manager@reliefsync.com` | `Manager@123` |
| Relief Manager | `relief@reliefsync.com` | `Relief@123` |
| Volunteer | `volunteer@reliefsync.com` | `Volunteer@123` |
| Donor | `donor@reliefsync.com` | `Donor@123` |

These passwords are public. Use them on your own computer only.

<details>
<summary><b>A five-minute tour</b></summary>

<br>

1. As **Shelter Manager**, create a relief request with two items.
2. As **Relief Manager**, approve it and dispatch part of it. It becomes *Partially delivered*.
3. Dispatch the rest. It becomes *Delivered*, and the stock history shows both movements.
4. As **Volunteer**, open your shelter's stock and report a low item.
5. As **Shelter Manager**, acknowledge the report.
6. As **Admin**, admit a family and look for the new row in the audit log.

</details>

<details>
<summary><b>Other commands and common problems</b></summary>

<br>

| Where | Command | What it does |
| :-- | :-- | :-- |
| `backend` | `npm run set-password -- <email> <password>` | Sets a new password for an account |
| `frontend` | `npm run lint` | Checks the code style |
| `frontend` | `npm run build` | Builds the site for production |

| Problem | Try this |
| :-- | :-- |
| The website cannot reach the server | Check that the API is running on port 5000 |
| `Unknown database 'reliefsync'` | Import `database/reliefsync.sql` first |
| Errors about stock reports or account deletion | Import the two numbered files as well |
| A demo login is refused | Import the database again, or use `set-password` |
| Port 3000 or 5000 is in use | Close the other program, then start again |

</details>

<img src="assets/dividers/screens.svg" width="100%" alt="">

## Screenshots

Taken from the running app with demo data. The figures on the landing page are samples and are labelled that way on the page.

| | |
| :-: | :-: |
| <img src="assets/screenshots/landing.png" alt="Landing page with the headline The right help to the right shelter, in sync"><br>Landing page | <img src="assets/screenshots/request.png" alt="A relief request opened in a side panel, with requested items and approve and cancel buttons"><br>Reviewing a relief request |
| <img src="assets/screenshots/dispatch.png" alt="Dispatch form listing outstanding items beside the stock available"><br>Dispatching supplies | <img src="assets/screenshots/medical.png" alt="Medical support page with cases, priorities and assigned teams"><br>Medical support |

## Challenges and learning

> [!NOTE]
> Draft, written from the code. To be checked and put in the author's own words.

**Two people, one sack of rice.** Two people can dispatch the last stock at the same second. The API locks the rows it is about to change (`SELECT … FOR UPDATE`) and does the whole dispatch in one transaction, so the second request sees the new balance and is refused. → [distributionItemController.js](backend/controllers/distributionItemController.js)

**A number stored in two places.** A shelter's occupancy is kept on the shelter for speed, and can also be counted from its active admissions. The two must never disagree, so admitting or discharging a family changes both in the same transaction. → [shelterAdmissionController.js](backend/controllers/shelterAdmissionController.js)

**A token outlives a permission.** A login token stays valid for a day, but an account can be closed at any minute. The server reads the account again on every request, so access ends at once. → [authMiddleware.js](backend/middleware/authMiddleware.js)

**Hiding a button is not security.** Each rule in the interface is repeated on the server, and shelter managers are limited to their own shelters in the SQL itself.

**Deleting a person without deleting history.** Past distributions and admissions still point at the people who made them. Closing an account removes personal details and keeps the row. → [accountDeletion.js](backend/utils/accountDeletion.js)

<img src="assets/dividers/roadmap.svg" width="100%" alt="">

## Roadmap

- [ ] Automated tests for the API and the main screens
- [ ] Offline registration in the interface. The API and its queue exist, the screens do not.
- [ ] Use the tables already designed for facilities, special needs and affected areas
- [ ] Pages of results for long lists, loaded from the server
- [ ] Limits on repeated sign-in attempts, and login tokens kept out of browser storage
- [ ] A map of shelters, with the nearest free place
- [ ] Email or SMS alerts for low stock and approvals

ReliefSync is a university project with demo data. It needs a security review before it holds real people's information.

## Author

**Md. Nafis Imtiaj Prattay**<br>
Computer Science and Engineering · [@Prattay077](https://github.com/Prattay077)

ReliefSync began as a Database Management Systems course project. The [course report](Documentation/README.md) lists everyone who submitted it.

<sub>Interface and banner icons by <a href="https://lucide.dev">Lucide</a> (ISC). Banner lettering drawn from <a href="https://github.com/floriankarsten/space-grotesk">Space Grotesk</a> and <a href="https://rsms.me/inter/">Inter</a> (SIL Open Font License).</sub>
