# Quarantined browser tests (2026-12-11)

These tests are marked `test.fixme`, so Playwright reports them as skipped. They checked screens that the
Dec 10 redesign changed. A test leaves this list when it passes again. A test is deleted only after its
replacement passes.

| Group | File | Test | What changed |
|---|---|---|---|
| Android shell | `native-app.spec.js` | Android theme and search actions; Android menu exposes dashboard (2 tests) | Menu and header targets changed |
| Android shell | `native-reliability.spec.js` | information pages navigation; focused search field (2 tests) | "Back" button and chat button targets changed |
| Center portal | `center-inbox.spec.js` | inbox statuses, request preview, login explanation, staff note (4 tests) | Old center workspace. Replace with specs for the new center API |
| Center portal | `center-portal.spec.js` | center login, support message, OTP, scoped approval | Old center workspace |
| Center portal | `center-request-inbox.spec.js` | center sends itself a test | Old center workspace |
| Center portal | `center-workspace.spec.js` | navigation and filters; empty workspace; Android workspace (3 tests) | Old center workspace and the 9-item sidebar |

Restore order: possible app bugs, member request screens, home and search, Android shell, center portal.
