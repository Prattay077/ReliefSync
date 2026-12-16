# ReliefSync frontend

React 19 + Vite 8 single-page app for the ReliefSync disaster relief platform.

```
npm install
npm run dev      # http://localhost:3000  (proxies /api to http://localhost:5000)
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run lint     # ESLint (react-hooks + react-refresh rules)
```

The backend API must be running on port 5000. See the project root `README.md` for the full setup.

## Structure

```
src/
  main.jsx, App.jsx            entry, providers, global toaster
  index.css                    imports the files in styles/
  routes/AppRoutes.jsx         all routes, role guards, lazy-loaded pages
  styles/                      tokens.css, base.css, components.css
  components/
    ProtectedRoute.jsx         session and role guards
    ui/                        Button, Card, Badge, Field, Modal, ConfirmDialog, Drawer,
                               Toaster, DataTable, StatCard, Segmented, PageHeader, Feedback
    charts/                    BarList, ColumnChart, StackedBar, Meter, Ring
    layout/                    Sidebar, Topbar, CommandPalette (Ctrl/⌘ + K)
    brand/Logo.jsx
  layouts/                     MainLayout.jsx (signed-in app shell) and layout.css
  pages/
    WelcomePage.jsx, landing/  public landing page
    auth/                      sign in, sign up
    dashboards/                one workspace per role
    modules/                   Families, Shelters, Admissions, Inventory, Requests, Distributions,
                               Donations, Medical, Volunteers, Audit logs, shared forms
    UsersPage.jsx              accounts and deletion requests (admin)
    ProfilePage.jsx            own profile, password, skills, account deletion
    NotFoundPage.jsx
  services/
    apiClient.js               axios instance: adds the token, normalises errors
    api.js                     one function per REST endpoint
    authService.js             sign in, registration, profile, password
  context/                     AuthContext (JWT session), ToastContext
  hooks/                       useFetch, useLookups, useNewParam, useRole, useSignOut, useUi
  utils/                       constants and permissions, navigation, helpers, events, motion presets
```
