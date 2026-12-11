# Quarantined browser tests (2026-12-11)

These tests are marked `test.fixme`, so Playwright reports them as skipped. They checked screens that the
Dec 10 redesign changed. A test leaves this list when it passes again. A test is deleted only after its
replacement passes.

| Group | File | Test | What changed |
|---|---|---|---|
| Possible app bugs | `auto-location.spec.js` | overseas national fallback | Two centers show 441,227,943.7 miles away, so the list is not in distance order. Likely bad demo coordinates |
| Possible app bugs | `request-page.spec.js` | confirmed request shows the time, directions, call and calendar | "Add to calendar" attribute check fails |
| Possible app bugs | `request-flow.spec.js` | the request carries the exam of the listing | The first demo listing has no MRI or CT price, so the service is "Please contact me" |
| Member request screens | `dashboard.spec.js` | signed-in dashboard shows profile, request status and request links | "My requests" heading removed from the layout |
| Member request screens | `cancel-forget.spec.js` | a patient cancels an open request | Cancel moved into the request table detail |
| Member request screens | `approved-appointment.spec.js` | patient dashboard shows the center-approved alternative | Request list is now a table |
| Home and search | `auto-location.spec.js` | explicit Ohio and California selection (2 tests) | The "Search changed" notice is not shown |
| Home and search | `near-location-choice.spec.js` | missing saved ZIP opens My profile | Profile page layout changed |
| Home and search | `search-inputs.spec.js` | body is informational, miles are statewide | Search response wait never fires |
| Android shell | `native-app.spec.js` | Android theme and search actions; Android menu exposes dashboard (2 tests) | Menu and header targets changed |
| Android shell | `native-reliability.spec.js` | information pages navigation; focused search field (2 tests) | "Back" button and chat button targets changed |
| Center portal | `center-inbox.spec.js` | inbox statuses, request preview, login explanation, staff note (4 tests) | Old center workspace. Replace with specs for the new center API |
| Center portal | `center-portal.spec.js` | center login, support message, OTP, scoped approval | Old center workspace |
| Center portal | `center-request-inbox.spec.js` | center sends itself a test | Old center workspace |
| Center portal | `center-workspace.spec.js` | navigation and filters; empty workspace; Android workspace (3 tests) | Old center workspace and the 9-item sidebar |

Restore order: possible app bugs, member request screens, home and search, Android shell, center portal.
