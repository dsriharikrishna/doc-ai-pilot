# 04. User Roles & Permission Matrix

Access control combines **Organization-level RBAC** with **Document/Folder-level ACL overrides** (effective permission = highest granted explicit permission, bounded by org membership).

---

## 1. Organization-Level Roles

| Capability | Org Owner | Org Admin | Dept Lead | Member (Editor) | Viewer |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Delete / Transfer Organization | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage Org Settings & AI Budget | ✅ | ✅ | ❌ | ❌ | ❌ |
| Invite / Remove Members & Change Roles | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Audit Logs & Org Analytics | ✅ | ✅ | ❌ | ❌ | ❌ |
| Create / Manage Departments | ✅ | ✅ | ✅ (own dept) | ❌ | ❌ |
| Create Top-Level Folders & Templates | ✅ | ✅ | ✅ | ✅ | ❌ |
| Run Org-Wide Search (permitted docs) | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 2. Document & File-Level Permissions

| Action | Doc Owner | Editor | Commenter | Viewer |
| :--- | :---: | :---: | :---: | :---: |
| Read Document Content | ✅ | ✅ | ✅ | ✅ |
| View Version History | ✅ | ✅ | ✅ | ✅ |
| Download / Preview Attached Files | ✅ | ✅ | ✅ | ✅ |
| Add / Reply / Resolve Comments | ✅ | ✅ | ✅ | ❌ |
| Edit Document (TipTap / Yjs) | ✅ | ✅ | ❌ | ❌ |
| Upload / Attach Files | ✅ | ✅ | ❌ | ❌ |
| Restore Previous Version | ✅ | ✅ | ❌ | ❌ |
| Share Document / Manage Doc ACLs | ✅ | ✅ (if allowed) | ❌ | ❌ |
| Soft-Delete / Permanently Delete Doc | ✅ | ❌ | ❌ | ❌ |

---

## 3. Enforcement Rules
1. **Tenant Isolation First:** `TenantGuard` verifies `user.id` has an active `Membership` in `organizationId` before any role or ACL check runs.
2. **Deny by Default:** If no org-wide share or explicit user/department ACL exists on a private document, access is denied (`403 Forbidden` or `404 Not Found` to prevent existence probing).
3. **WebSocket Parity:** WebSocket room joins execute the exact same permission resolver as REST endpoints.
