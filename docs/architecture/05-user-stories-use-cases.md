# 05. User Stories & Use Cases

---

## 1. Use Case Diagram

```mermaid
flowchart LR
    Admin["Org Admin / Owner"]
    Editor["Editor / Dept Lead"]
    Commenter["Commenter / Viewer"]

    subgraph Workspace["Enterprise Knowledge Workspace"]
        UC1["Manage Orgs, Teams & Invites"]
        UC2["View Audit Logs & Analytics"]
        UC3["Create, Organize & Share Docs"]
        UC4["Real-Time Collaborative Editing"]
        UC5["Upload & Preview Files"]
        UC6["Comment, Reply & Mention"]
        UC7["Permission-Aware Search"]
    end

    Admin --> UC1
    Admin --> UC2
    Editor --> UC3
    Editor --> UC4
    Editor --> UC5
    Editor --> UC6
    Editor --> UC7
    Commenter --> UC6
    Commenter --> UC7
```

---

## 2. Key User Stories

### Organization & Access
- **US-01:** As an **Org Admin**, I want to invite employees by email and assign them to departments so they automatically inherit team knowledge-base access.
- **US-02:** As an **Org Owner**, I want to inspect immutable audit logs of document shares and role changes so we can pass security compliance reviews.

### Document Authoring & Collaboration
- **US-03:** As an **Editor**, I want to create an Engineering RFC from a template and organize it into a folder so the team follows a consistent format.
- **US-04:** As an **Editor**, I want to co-edit a document simultaneously with teammates and see their live cursors so we don't overwrite each other's changes.
- **US-05:** As an **Editor**, I want to restore an earlier document version if a section is accidentally deleted.

### Discussions, Files & Discovery
- **US-06:** As a **Commenter**, I want to `@mention` a teammate in a comment thread so they receive an in-app and email notification to review a section.
- **US-07:** As an **Editor**, I want to attach PDFs and diagrams directly to a document and preview them inline without downloading every file.
- **US-08:** As a **Viewer**, I want to search across all documents I have access to and see ranked snippets without seeing private HR/Executive docs.
