# Support Hub integrations — administrator setup

This release adds three integration capabilities:

1. Google Workspace OAuth with the narrow Gmail `gmail.compose` scope. The app creates **drafts only**; it never sends messages.
2. Browser-side imports for JSON, CSV, and Excel XLSX files, with a preview and possible-duplicate check before records are added.
3. Live resource search through a server-side public search request, restricted to official government and Florida school-district domains. Curated official starting points are shown if live search is unavailable. Coordinators can add a result to the selected applicant's email draft.

## Gmail OAuth setup

The Gmail API connection is not active until an agency Google Workspace administrator approves and configures it.

1. In the agency-approved Google Cloud project, enable the Gmail API.
2. Create a Web application OAuth client. Configure the consent screen according to agency policy (prefer an internal Workspace app if permitted).
3. Add this exact Authorized redirect URI to the OAuth client:

   `https://pre-enrollment-support-hub.vercel.app/api/gmail/callback`

4. In the Vercel production environment, configure these environment variables:

   - `GOOGLE_CLIENT_ID` — OAuth web client ID
   - `GOOGLE_CLIENT_SECRET` — OAuth web client secret
   - `GOOGLE_REDIRECT_URI` — the exact callback URI above
   - `GMAIL_SESSION_ENCRYPTION_KEY` — a base64-encoded 32-byte random key (generate securely, e.g. `openssl rand -base64 32`)

5. Redeploy after setting the variables. Open the Support Hub, generate a family email draft, and choose **Connect Google Workspace**. Complete the agency Google consent flow.

Requested OAuth scopes: `openid`, `email`, and `https://www.googleapis.com/auth/gmail.compose`. No inbox-reading scope is requested. The refresh token is stored in an encrypted, Secure, HttpOnly, SameSite=Lax cookie; it is not written to localStorage. The draft endpoint calls Gmail's drafts API only.

To disconnect, use the Disconnect control in the email draft area. If the Google account grant must also be revoked, revoke it through the Google Account security page or Workspace administrator.

**Do not put OAuth client secrets or encryption keys in source code or chat.** Agency IT/security must approve the OAuth application, scopes, account, retention, and deployment before use with any real applicant information.

## Live resource search setup

For reliable in-app live results, create a Google Programmable Search Engine configured to search the web (the application adds official-domain filters to each query), enable the Custom Search JSON API in the Google Cloud project, and configure these Vercel production environment variables:

- `GOOGLE_CSE_API_KEY` — API key restricted to the Custom Search JSON API
- `GOOGLE_CSE_ENGINE_ID` — Programmable Search Engine ID

Redeploy after adding them. Search results are still filtered server-side to official government and Florida school-district domains. If the Google search credentials are not configured or the provider is unavailable, the endpoint attempts public search fallbacks and then returns curated official sources with a notice. Never put search API credentials in frontend code.

## Import behavior

- JSON accepts an array or an object containing a `cases` array.
- CSV and XLSX use the first worksheet and recognize common name/contact/phone/email column labels.
- File parsing occurs in the browser; file contents are not posted to the server.
- Records appear in a preview. Possible duplicates are identified by matching normalized applicant name and email; confirm import to add non-matching rows.
- Imported fields are not verified. The coordinator must compare them with the original source.
- PDF/OCR extraction, direct case-management connections, and secure shared record storage are not included.

## Resource search behavior

The resource endpoint sends only the general search topic to a public search provider. Results are filtered to official government, Florida DOE, Florida APD/other state agency, and Florida school-district domains. If live results cannot be retrieved, curated official links are returned. The search is a starting point, not an eligibility determination or confirmation that a specific document is required.

Do not enter applicant names, dates of birth, phone numbers, case identifiers, diagnoses, or other identifying details into the public resource search.

## Prototype limitation

The application still uses browser-local storage and has no staff authentication or shared secure database. Use fictional demonstration records only. These additions do not make the prototype approved for PHI, Medicaid, disability, or student education records. Agency IT, privacy, security, and records-management approval plus a secure production data architecture are prerequisites for real casework.
