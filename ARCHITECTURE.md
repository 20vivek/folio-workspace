# Folio architecture

One Worker serves the Vite bundle and routes /api requests to Hono. This keeps browser requests on one origin and avoids a separate server process. D1 provides persistent relational storage with a local SQLite development path.

```mermaid
flowchart LR
 Browser --> UI[React dashboard and Tiptap]
 UI -->|same-origin requests| API[Hono REST API]
 API --> Guard[Resolve demo identity and validate input]
 Guard --> Docs[Create, import, read and update]
 Guard --> Shares[Owner grant and revoke]
 Docs -->|permission and revision predicates| DB[(D1)]
 Shares --> DB
```

```mermaid
erDiagram
 USERS ||--o{ DOCUMENTS : owns
 USERS ||--o{ SHARES : receives
 DOCUMENTS ||--o{ SHARES : grants
 USERS {
  text id PK
  text name
  text email UK
  text created_at
 }
 DOCUMENTS {
  text id PK
  text owner_id FK
  text public_access
  text title
  text content
  integer revision
  text created_at
  text updated_at
 }
 SHARES {
  text document_id PK,FK
  text user_id PK,FK
  text permission
  text created_at
 }
```

## Trust and persistence

Public health and user endpoints support bootstrapping. Protected routes resolve X-Demo-User against seeded records. A reviewer can quickly switch roles without onboarding. Anyone can spoof the header, so the deployment is suitable only for disposable content. The API sets the owner and ignores client ownership on creation. The effective role combines ownership, named grants and public access. Public links explicitly use only the public role. Only the immutable owner can manage the recipient list. The composite key prevents duplicates. Owner and recipient indexes support dashboard queries. Times use UTC.

The client sends raw file bytes and a URL-encoded filename. The Worker validates UTF-8 and creates paragraph nodes. Limiting import to text avoids a second rendering engine. The server checks a bounded tree of permitted Tiptap nodes, marks and attributes. Serialized JSON preserves formatting without accepting raw HTML. List responses omit document bodies. The editor loads on demand.

## Save protocol

Edits increment a local change counter. A one-second pause or manual save sends the current snapshot and expected revision. Only one write runs at once. Its response acknowledges only that snapshot. Later keystrokes schedule another save. A single conditional SQL update checks access, owner-only rename and revision before incrementing the revision. A stale write returns 409. Removing a grant from a private document blocks subsequent requests, though an already loaded copy remains visible. A lost response can also cause a conflict on retry. Errors retain the draft in memory.

## Deletion

The dashboard sends document IDs and expected revisions to DELETE /api/documents. A single statement materializes eligible rows using the authenticated demo owner and expected revisions. It deletes only if the full request is eligible. Foreign keys cascade share removal. No trash or restore store is retained.

## Boundaries

Sharing is asynchronous. Comments, live cursors, history and document conversion were deferred. The public Worker uses a remote APAC D1 database. Both Chrome scenarios passed against the hosted service. With another 2–4 hours, add a copy-draft action, a side-by-side conflict view and browser coverage for recovery. Real identity and abuse controls are prerequisites for private production use.
