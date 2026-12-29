# 09. Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ MEMBERSHIPS : has
    ORGANIZATIONS ||--o{ DEPARTMENTS : contains
    ORGANIZATIONS ||--o{ INVITATIONS : sends
    ORGANIZATIONS ||--o{ FOLDERS : owns
    ORGANIZATIONS ||--o{ DOCUMENTS : owns
    ORGANIZATIONS ||--o{ AUDIT_LOGS : records

    USERS ||--o{ MEMBERSHIPS : belongs_to
    USERS ||--o{ SESSIONS : holds
    USERS ||--o{ OAUTH_ACCOUNTS : links
    USERS ||--o{ NOTIFICATIONS : receives

    DEPARTMENTS ||--o{ DEPARTMENT_MEMBERS : groups
    MEMBERSHIPS ||--o{ DEPARTMENT_MEMBERS : assigned_to

    FOLDERS ||--o{ FOLDERS : parent_of
    FOLDERS ||--o{ DOCUMENTS : contains

    DOCUMENTS ||--o{ DOCUMENT_ACLS : grants
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : snapshots
    DOCUMENTS ||--o{ YJS_UPDATES : streams
    DOCUMENTS ||--o{ COMMENTS : hosts
    DOCUMENTS ||--o{ FILES : attaches
    DOCUMENTS ||--o{ DOCUMENT_ACTIVITIES : logs

    COMMENTS ||--o{ COMMENTS : replies_to

    ORGANIZATIONS {
        uuid id PK
        string name
        string slug UK
        jsonb settings
        timestamptz created_at
    }
    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string avatar_url
        timestamptz created_at
    }
    MEMBERSHIPS {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        enum role
        timestamptz created_at
    }
    DOCUMENTS {
        uuid id PK
        uuid organization_id FK
        uuid folder_id FK
        uuid author_id FK
        string title
        jsonb content_json
        bytea yjs_state
        tsvector search_vector
        int version
        boolean is_template
        timestamptz deleted_at
        timestamptz updated_at
    }
    DOCUMENT_ACLS {
        uuid id PK
        uuid organization_id FK
        uuid document_id FK
        uuid user_id FK
        uuid department_id FK
        enum permission
    }
    DOCUMENT_VERSIONS {
        uuid id PK
        uuid document_id FK
        uuid created_by FK
        int version_number
        jsonb content_json
        bytea yjs_state
        timestamptz created_at
    }
    YJS_UPDATES {
        bigint id PK
        uuid document_id FK
        bytea update_blob
        timestamptz created_at
    }
    COMMENTS {
        uuid id PK
        uuid organization_id FK
        uuid document_id FK
        uuid parent_id FK
        uuid author_id FK
        text body
        boolean is_resolved
        timestamptz created_at
    }
    FILES {
        uuid id PK
        uuid organization_id FK
        uuid document_id FK
        uuid uploaded_by FK
        string s3_key UK
        string mime_type
        bigint size_bytes
        enum status
        timestamptz created_at
    }
    NOTIFICATIONS {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        string type
        jsonb payload
        timestamptz read_at
        timestamptz created_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid organization_id FK
        uuid actor_id FK
        string action
        string target_type
        uuid target_id
        jsonb metadata
        timestamptz created_at
    }
```
