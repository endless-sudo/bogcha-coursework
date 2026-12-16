# Bogcha Web Development Technical Report

UDE5007CM Web Development

Project repository: https://github.com/endless-sudo/bogcha-coursework

Deployment: https://bogcha-coursework.onrender.com

Assessed branch: main

## 1. Problem definition

Bogcha is a demonstration kindergarten management application designed around the everyday work of administrators and parents. A kindergarten needs to maintain records of children and groups, track attendance and keep a record of invoices and payments. When these activities are spread across separate documents, staff may have difficulty identifying the current record or understanding who can see it. The project brings these workflows together in a browser application with a shared database.

The main users are staff members who manage records and parents who need to see information about their linked children. These users have different responsibilities. An administrator needs to create and maintain records, while a parent should only see information associated with their account. The system therefore includes authentication and permission checks on the server. The interface presents the available functions through separate views.

The project focuses on a manageable set of workflows. Staff can work with groups, children, attendance and finance records. Parents can register an account and sign in, although an administrator must arrange the link to a child. Payments are recorded manually for demonstration purposes. The application does not process bank cards or transfer money. All hosted demonstration data should be synthetic.

## 2. Networking and communication

The browser communicates with the server through HTTP requests made by the frontend fetch wrapper. The deployed application uses HTTPS. The browser first resolves the service hostname through DNS and establishes a secure connection before sending requests. The public hostname identifies the Render service, which receives traffic through its hosting infrastructure. The browser does not connect directly to PostgreSQL.

The API uses resource paths and HTTP methods to express operations. A GET request retrieves information, while a POST request submits data for creation or an action such as sign-in. A PUT request updates a child record and a DELETE request archives it. JSON provides a format that both JavaScript and the server can handle. A response contains an HTTP status and, where appropriate, a JSON body.

For example, a sign-in request goes to the authentication login endpoint with a phone number and password in its JSON body. A successful response contains user information and tokens. An invalid login returns an authentication error. The frontend stores the access token and includes it in the Authorization header of subsequent protected requests. Passwords and tokens should be hidden when capturing evidence.

A second example is the request to retrieve children under a kindergarten. Its path contains the kindergarten identifier and the request carries the bearer token. The server verifies the token and checks permissions for that kindergarten before accessing the database. A request without valid credentials receives a 401 response. An authenticated user without the required permission receives a 403 response.

The deployed frontend and API share an origin, simplifying browser requests. Cross-origin requests from a separate development server require a suitable CORS policy. CORS is enforced by browsers and does not replace authentication. HTTPS protects information while it travels between the browser and hosting service. Stateless access tokens allow the server to verify requests independently, although the application also stores refresh-token information for revocation.

## 3. Server configuration and hardening

The backend uses Node.js and Express. Express routes requests to authentication, health and resource handlers. Middleware applies security headers, parses JSON and handles errors. The application uses Helmet for security headers and rate limiting to reduce excessive traffic. Authentication also records repeated failed login attempts and temporarily blocks further attempts for the affected phone number.

Configuration is supplied through environment variables. The database connection string, token secret and identity encryption key must remain outside the repository. The hosting service supplies the production environment and port. The health endpoint checks service availability and database connectivity. Render builds the frontend and installs backend dependencies before starting the Node.js server.

The hosted service provides an HTTPS address and manages the public routing layer. The database connection uses TLS in production. The database is separate from the browser and its connection details are available to the backend through the service configuration. Restricting access to the private database network reduces the exposure of the database endpoint.

An alternative deployment could use a virtual machine with Nginx as a reverse proxy. Nginx could terminate TLS, serve static files and forward API requests to Node.js. This approach would provide more control over routing and configuration. It would also require maintenance of the operating system, certificates, process supervision and monitoring. Render reduces that operational work for this coursework, although the free service can become idle and take time to start.

Security remains a shared responsibility. The server checks permissions on each protected resource route. Passwords are hashed before storage, and sensitive identity values are protected and masked in responses. Parameterised SQL separates query structure from supplied values. Production use would require further review of credential management, monitoring, backup procedures and account recovery.

## 4. Database design

PostgreSQL stores the application data in related tables. Kindergartens contain groups and children. Membership and role tables connect users to permissions within a kindergarten. Attendance records refer to children, and invoices and payments represent financial activity. These relationships allow the application to retrieve information without repeating the same details in every record.

The entity relationship diagram in the repository describes the main relationships. A group belongs to a kindergarten, while a child belongs to a group and kindergarten. An attendance entry refers to a child and a day. The application uses an upsert so that a repeated attendance entry for the same child and day updates the existing record. This avoids creating duplicate daily entries.

Invoices refer to children, and payments refer to invoices. The API calculates an invoice balance from its amount and recorded payments. Monetary values are represented in tiyin as integers. Keeping values in the smallest currency unit avoids relying on binary floating-point arithmetic for amounts. Payments are manual records and should never be presented as evidence of a successful card transaction.

The child routes support creation, retrieval, modification and archival. Archiving changes the active flag so that associated attendance and invoice records remain available for history. The normal child listing excludes archived records. The update route checks that the selected group belongs to the same kindergarten. The permission middleware checks the requesting user before the mutation proceeds.

SQL statements pass values through placeholders rather than concatenating them into commands. This prevents a supplied name from becoming executable SQL syntax. Validation and database constraints provide additional protection. These mechanisms have different purposes because input validation alone cannot replace parameterised queries or access control.

## 5. Application architecture and interface

The frontend uses React components built with Vite. The public landing page introduces the application and provides navigation to sign-in. The sign-in screen also offers parent registration. Registration collects a name, phone number and password. The server assigns the parent role, so a visitor cannot select an administrator role through the registration request.

The staff dashboard presents operational information and offers actions for groups, children and finance. The overview includes a fourteen-day attendance chart, a finance snapshot and a permission-filtered activity feed. The child directory also supports filtering by group. The chart counts records for the current active roster, so archived children are excluded from its historical totals. Finance totals include all invoices, while the register displays the latest 200 and payment history displays the latest 50. The parent dashboard retrieves linked children and their attendance and invoice information. The frontend uses a small API wrapper to attach credentials and handle unsuccessful responses. Keeping request logic in one place reduces duplication across components.

Responsive styling uses flexible layouts and breakpoint-specific classes. The landing page includes illustrations, photographs and motion effects to introduce the application. These visual elements support the presentation while the application controls remain standard form fields and buttons. The registration form labels its inputs and provides feedback when the server rejects a request.

The server remains the authority for data access. Hiding a button in the interface would not prevent a direct API request. For this reason, the backend checks roles and kindergarten membership independently. The client and server share JSON structures, but each layer has a separate responsibility. The database enforces relationships and uniqueness where constraints are defined.

## 6. Critical evaluation

Node.js and Express were chosen because JavaScript is used across the application and Express offers a small routing and middleware model. A framework such as NestJS could provide more structure for a larger team. Its additional conventions would also increase the initial learning and configuration work for this project.

PostgreSQL was selected for its relational constraints and support for transactional SQL. A document database could make some flexible records easier to store, but the relationships between children, groups, invoices and payments benefit from relational integrity. The pg driver exposes parameterised queries directly. An object relational mapper could reduce repeated query code, although it would introduce another abstraction to learn and maintain.

JWT access tokens allow the server to verify a signed credential on each request. The application also issues refresh tokens that can be revoked. A server-side session with an HttpOnly cookie could reduce exposure of access credentials to frontend scripts. The current browser storage approach requires careful protection against script injection. The client does not currently automate token refresh, so users may need to sign in again when their access token expires.

Render provides a convenient deployment path for the application and a managed database. A self-managed server would offer additional control, while requiring more operational work. The free hosting tier has limitations, including possible startup delays and database expiry. The deployment should be checked before the demonstration and the database lifecycle reviewed before continued use.

## 7. Testing and results

Testing covered the production frontend build, public health checks and integration behavior against a disposable local PostgreSQL instance. The isolated tests created synthetic records and exercised authentication, permission checks, group and child creation, attendance, invoices and manual payments. They also checked masking of identity data and revocation of refresh tokens.

The integration suite verified successful child updates and archival, including rejection of an update to an archived record. Registration tests checked that a valid request creates a parent account and malformed input receives a validation error. Permission tests checked that a parent could not access staff group resources and that an unknown tenant was denied. The recorded results are available in the repository. The latest isolated suite passed 42 checks, including the attendance and finance summaries and permission denials. An optional local-only seed supplies synthetic historical records and was run twice to check repeatability.

The public read-only checks confirmed that the service and database health endpoint responded successfully. Anonymous and invalid-token requests were denied, and an unknown route returned 404. Response headers were inspected for security settings. Write tests were performed locally to avoid leaving unwanted records in the public demonstration database.

These checks provide evidence for the tested paths. They do not establish complete security or accessibility coverage. Additional work could include automated browser tests for registration and dashboard interactions, concurrency tests for financial operations, and checks across more screen sizes. Screenshots of actual requests and hosting settings should accompany this report.

## 8. Conclusion and acknowledgement

Bogcha demonstrates a connected frontend, REST API and relational database for kindergarten administration. The project shows how HTTP requests, authentication, permissions and database relationships work together across the application. The public deployment makes the interface available for demonstration, while the local integration suite provides a safer environment for testing mutations.

The most important limitations concern production readiness. Public demo credentials are intended only for synthetic records. Real deployment would require stronger account management, operational monitoring, regular security review and a tested recovery process. The application also needs broader automated browser coverage and a complete client token lifecycle.

AI assistance was used to implement and debug code, prepare tests and documentation, and draft this report. The student must review the implementation, verify the evidence and understand the decisions before submission and the viva. Any additional assistance should be included in the final acknowledgement.

The demonstration should begin by showing the landing page and signing in with the synthetic administrator account. The student can then select a group, create a synthetic child and inspect the resulting record. The child API supports updating and archiving through authenticated requests. The child directory now exposes editing and an archive confirmation dialog. The daily register supports a date, group and status filter. The finance screen presents invoice balances and recent manual payments, with a child selector for invoice management.

For the networking evidence, capture the login request and a protected children request in the browser Network panel. Record the request method, status, content type and relevant response fields. Redact credentials, tokens and personal identifiers before placing the images in the report. Capture the hosting build and start configuration with environment values hidden. The screenshots should reflect the actual deployed revision being assessed.

The integration test file requires an isolated local database and deliberately rejects a remote database address. This protects the hosted demonstration from test records. The results are a snapshot of the tested revision and should be interpreted alongside the source code. A future improvement would automate the suite in a clean environment and add browser tests for keyboard navigation, error messages and responsive layouts.

## References

Express. Documentation. https://expressjs.com/

PostgreSQL. Documentation. https://www.postgresql.org/docs/

MDN Web Docs. HTTP overview. https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview

Render. Documentation. https://render.com/docs

React. Documentation. https://react.dev/
