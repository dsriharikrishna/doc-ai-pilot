# Sprint 04: Authentication, Multi-Tenancy, Orgs & Enterprise RBAC

**Weeks:** 7–8 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 5 (Authentication, RBAC & Multi-Tenancy)  
**System Design Focus:** G. Security Architecture (JWT, Refresh Rotation, OAuth2, RBAC, Tenant Isolation)

---

## Sprint Goal
Implement secure authentication, multi-tenant organization management, department/team structure, invitations, and strict role-based access control across backend and frontend.

---

## Deliverables & Tasks

### 1. Backend Modules (`apps/api`)
- [x] **Identity Module:** Register, Login (`bcryptjs` password hashing), JWT Access Token (15m) + Refresh Token rotation (`httpOnly` cookie, session family reuse detection), Logout, OAuth2 (Google/GitHub).
- [x] **Organization Module:** Create org, org settings, departments/teams CRUD, invite member via signed token, accept invitation, membership & role updates.
- [x] **Security Guards:** `JwtAuthGuard`, `TenantGuard` (extracts & verifies `organizationId` membership), `RolesGuard` using `@RequireRoles(...)`.
- [x] **Integration Tests:** Verify cross-tenant isolation (Org A user receives `403` on Org B resources) and token rotation reuse detection.

### 2. UI Instructions (`apps/web`)
- **Routes to Implement:**
  - `/login`, `/register`, `/invite/[token]` — Auth pages (centered card layout, max-width `400px`).
  - `/orgs/new` — Create Organization onboarding flow.
  - `/workspace/[orgSlug]/settings` — Organization settings (General, Members, Departments/Teams, Invitations).
- **Components & Forms (React Hook Form + Zod):**
  - `LoginForm` & `RegisterForm` with inline field validation, password visibility toggle, and OAuth2 provider buttons ("Continue with Google / GitHub").
  - `OrgSwitcher` dropdown in the top-left of the sidebar showing current org avatar, name, role badge, and "Create Organization" action.
  - `MembersTable` (`DataTable`) with role selector dropdown (`Owner`, `Admin`, `Editor`, `Viewer`), search filter, and "Invite Member" `Dialog`.
  - `DepartmentsPanel` for creating teams and assigning members.
- **UX & Auth State Rules:**
  - Implement automatic silent token refresh on `401` responses via Axios/fetch interceptor; redirect to `/login?next=...` if refresh fails.
  - Role-gate UI controls (hide or disable "Invite" / "Settings" for non-admins with tooltip explanation).
  - Show clear empty states when an org has no departments or pending invites.

---

## Definition of Done
- [x] Users can register, log in (credentials + OAuth2), create/switch orgs, invite teammates, and manage roles.
- [x] Refresh token rotation and session revocation work end-to-end.
- [x] Automated tests confirm zero cross-tenant data leakage.
- [x] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test`) + Playwright E2E/regression tests (`apps/web`: `npm run test:e2e` covering register, login, org switch, invite, RBAC, and Sprint 03 regression) pass against Docker.
