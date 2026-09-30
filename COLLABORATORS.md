# Collaborators Guidelines

Welcome to the Secure File Portal project! To maintain a scalable, maintainable, and professional codebase, all contributors are expected to follow the standards and conventions outlined in this document.

## 1. Getting Started

### 1.1 Cloning the Repository
First, clone the repository to your local machine:
```bash
git clone https://github.com/Marginz-Solutions/Secure-File-Portal.git
cd secure-file-portal
```

### 1.2 Backend Setup
Navigate to the `backend` directory and install the necessary dependencies:
```bash
cd backend
npm install
```
**Environment Configuration:**
Create a `.env` file in the `backend/` directory. Use the following keys and provide the appropriate values:

| Key | Description |
| :--- | :--- |
| `NODE_ENV` | Application environment (e.g., `dev`, `prod`). |
| `PORT` | Port number for the backend server (e.g., `5000`). |
| `API_BASE_VERSION` | API version prefix (e.g., `v1`). |
| `FRONTEND_BASE_URL` | URL of the frontend application (e.g., `http://localhost:3000`). |
| `WEB_APPLICATION_NAME` | Name of the web application. |
| `MONGODB_URI` | MongoDB connection string (e.g., `mongodb://localhost:27017/db_name`). |
| `JWT_ACCESS_TOKEN_SECRET` | A strong, random secret key for signing access tokens. |
| `JWT_REFRESH_TOKEN_SECRET` | A strong, random secret key for signing refresh tokens. |
| `VAPID_PUBLIC_KEY` | Public key for Web Push notifications (generated via VAPID). |
| `VAPID_PRIVATE_KEY` | Private key for Web Push notifications (generated via VAPID). |
| `VAPID_EMAIL` | Contact email for the VAPID notification service. |
| `BREVO_API_KEY` | API key for Brevo (formerly Sendinblue) email service. |
| `BREVO_EMAIL` | Sender email address for the Brevo service. |
| `MAILTRAP_API_KEY` | API key for Mailtrap email testing service. |
| `MAILTRAP_INBOX_ID` | Inbox ID for the Mailtrap testing service. |
| `TWILIO_ACCOUNT_SID` | Account SID for Twilio SMS service. |
| `TWILIO_AUTH_TOKEN` | Auth token for Twilio SMS service. |
| `TWILIO_MESSAGING_SERVICE_SID` | Messaging Service SID for Twilio. |
| `EMAIL_SANDBOX` | Set to `true` to enable email sandbox/testing mode. |
| `LOG_LEVEL` | Logging level (e.g., `debug`, `info`, `error`). |
| `LOG_RETENTION_DAYS` | Number of days to retain server logs. |
| `AUDIT_LOG_RETENTION_DAYS` | Number of days to retain audit logs. |
| `AUDIT_LOG_ENABLED` | Set to `true` to enable audit logging. |
| `WEBSOCKET_MAX_LISTENERS` | Maximum number of simultaneous WebSocket listeners. |
| `PERMISSION_CLEANUP_INTERVAL` | Interval (in minutes) for the permission cleanup task. |

**Running the Server:**
To start the backend in development mode (with hot-reloading):
```bash
npm run dev
```

**Build Command**
```bash
npm run build
```

### 1.3 Frontend Setup
Navigate to the `frontend` directory and install the dependencies:
```bash
cd ../frontend
npm install
```
If not working, use this
```bash
npm install --force
```

**Environment Configuration:**
Create a `.env` file in the `frontend/` directory with the following keys:

| Key | Description |
| :--- | :--- |
| `VITE_API_BASE_URL` | The full base URL for the backend API (e.g., `http://localhost:5000/api/v1`). |
| `VITE_WEB_APPLICATION_NAME` | The display name of the web application. |
| `VITE_NODE_ENV` | Application environment for the frontend (e.g., `dev`, `prod`). |

**Running the Server:**
To start the frontend development server:
```bash
npm run dev
```

**Build Command**
```bash
npm run build
```

## 2. Directory Structure Overview

The project is divided into a `backend` (Node.js/TypeScript) and a `frontend` (React/TypeScript).

### Backend (`/backend/src`)
We follow a **Layered Architecture** (Controller -> Service -> Model).

- **`config/`**: Contains application configuration files, environment variable setups, and third-party integrations (e.g., database connection, email transporter).
- **`controllers/`**: Responsible for handling incoming HTTP requests, validating input, and calling the appropriate service methods.
- **`middleware/`**: Custom Express middlewares for security (JWT auth), request logging, and centralized error handling.
- **`models/`**: Defines database schemas and models (using Mongoose). These represent the data structure of the application.
- **`queues/`**: Manages background tasks and asynchronous job processing, such as email queues or heavy data tasks.
- **`routes/`**: Bridges HTTP endpoints to their respective controllers, organizing the API surface.
- **`services/`**: The core business logic layer. Services handle data processing and interact directly with the models.
- **`utils/`**: A collection of reusable helper functions, constants, and shared enums used across the backend.

### Frontend (`/frontend/src`)
We follow **Feature-Driven Development** principles.

- **`assets/`**: Stores static files like brand images, SVG icons, and other non-code assets.
- **`components/`**: Houses global, reusable UI components (in `ui/`) and layout fragments used across the entire application.
- **`contexts/`**: Contains React Context providers for managing global state like Authentication and UI Themes.
- **`dashboards/`**: Specialized components and layouts for role-based dashboards (e.g., Admin vs. User).
- **`features/`**: Modularized business logic. Each folder (e.g., `auth`, `file-manager`) is self-contained with its own components, hooks, and Redux slices.
- **`hooks/`**: Global custom React hooks for common tasks like local storage management or window resizing.
- **`main-layouts/`**: Top-level structural components that define the shell of the application (Sidebar, Header wrapper).
- **`pages/`**: View-level components mapped to routes. Pages compose multiple features and components into a single screen.
- **`services/`**: Shared API clients (Axios/Fetch) and external service integrations.
- **`styles/`**: Global CSS, Tailwind configurations, and theme-specific styling files.
- **`types/`**: Centralized TypeScript interfaces and type definitions shared across the frontend.
- **`utils/`**: Helper functions for data formatting (dates, strings) and client-side validation logic.


## 3. Naming Conventions
Consistency in naming is critical for codebase navigation.

### Files
- **Backend Files**: Use `kebab-case` and include the type in the suffix.
  - *Correct:* `user.controller.ts`, `audit-log.model.ts`, `auth.routes.ts`.
  - *Incorrect:* `UserController.ts`, `auditLog.model.ts`.
- **React Components**: Use `PascalCase`.
  - *Correct:* `FileManager.tsx`, `PermissionList.tsx`.
- **React Hooks**: Use `camelCase` with the `use` prefix.
  - *Correct:* `usePermissionsFlow.ts`, `useAuth.ts`.
- **Utilities/Services**: Use `camelCase`.
  - *Correct:* `apiClient.ts`, `textFormatter.ts`.

### Directories
- All directories in both frontend and backend must use **kebab-case**.
  - *Correct:* `access-management`, `file-manager`, `user-management`.
  - *Incorrect:* `AccessMangement`, `User_Management`.


## 4. Best Practices

### Separation of Concerns (Frontend)
- **Extract Logic**: Do not bloat components with business logic. Move complex state management, API calls, and side effects into **Custom Hooks** (either inside `features/[name]/hooks/` or `pages/[name]/hooks/`).
- **UI Components**: Keep components in `src/components/ui` "dumb"—they should only receive props and handle styling/basic interaction.

### Type Management
- **Shared Types**: Move types used across multiple files or layers to `src/types`.
- **Local Types**: Keep types local to their file or folder only if they are not used elsewhere.
- **Avoid Typo-Driven Naming**: Use `.model.ts` for database schemas (never `.modal.ts`, which refers to UI elements).

### Redux Usage
- Keep Redux slices within their respective `features/` directory.
- Use Feature Hooks to wrap `useDispatch` and `useSelector` to provide a cleaner API to your components.


## 5. Never forgot
1. Ensure all new files follow the naming conventions above.
2. Run linting, type-checking and build using the above command before submitting.
3. Add meaningful comments explaining *why* complex logic exists.
