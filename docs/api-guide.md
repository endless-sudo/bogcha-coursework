# API guide

All routes use JSON. Protected routes require an Authorization: Bearer <accessToken> header. Replace IDs with UUIDs returned by the API. Tenant routes begin with /api/kindergartens/:kid.

| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Service and database health |
| POST | /api/auth/register | Create a parent using name, phone and password |
| POST | /api/auth/login | Obtain access and refresh tokens using phone and password |
| POST | /api/auth/refresh | Exchange refreshToken for an access token |
| POST | /api/auth/logout | Revoke refreshToken |
| GET | /api/auth/me | Current user |
| GET | /api/kindergartens | Accessible kindergartens |
| GET | /api/me/children | Parent-linked children |
| GET, POST | /groups | List or create groups with name and capacity |
| GET, POST | /children | List or create children with group_id, name and birth_date |
| PUT, DELETE | /children/:childId | Update name, birth_date and group_id, or archive a child |
| GET | /activity | Recent changes filtered by the caller’s permissions |
| GET | /attendance/summary?end=YYYY-MM-DD&days=14 | Daily counts for active children, up to 31 days |
| GET | /finance/summary | Invoice totals, latest 200 invoices and 50 payments |
| GET, POST | /attendance | Read by day or record child_id, day and check_in or absence |
| GET | /children/:childId/invoices | List invoices and balances |
| POST | /invoices | Create with child_id, month, amount in tiyin and due_date |
| POST | /payments | Record a manual payment with invoice_id, amount and reference |

Resource paths after /api/me/children are relative to the tenant prefix. Permissions and membership are checked by the server. Registration always assigns the parent role. An administrator must link children separately. Responses include 400 for invalid input, 401 for missing credentials, 403 for denied access, 404 for missing records and 409 for duplicates. Deletion archives children to preserve historical records. Payments do not charge cards.
