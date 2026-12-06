# MySelfPay iOS cloud build

Bundle ID: `com.onesmarter.myselfpay`  
Apple team: `73J498V493`  
Initial iOS version: `1.0.0`

The iOS app uses the live MySelfPay website over HTTPS in WKWebView, with the same native mobile UI as Android. It keeps the Android screens unchanged and adds an iOS edge-swipe Back gesture, secure external links, connection recovery, location permission text, and iPhone/iPad safe areas. There is no extra bottom toolbar. Account cookies remain in Apple's persistent WebKit store. There is no offline directory download. Private request URLs are not saved as the last launch screen.

The website must include this commit's `MySelfPayiOS/` user-agent support before testing the app. GitHub Actions does not deploy the website itself; the existing website deployment follows the frontend repository.

## Run a Mac build without owning a Mac

1. Open this repository on GitHub, then **Actions → iOS cloud build → Run workflow**.
2. Select `simulator` for the first run. This runs frontend checks, generates the Xcode project, compiles the iOS app and executes its route/security tests on an iPhone simulator.
3. Download the run artifact. `MySelfPay-simulator.zip` is for a Mac simulator, not an installable iPhone IPA.
4. Configure the signing secrets below to build a signed IPA. Choose `archive` to export it without uploading to Apple.
5. Choose `testflight` only when the App Store Connect record and upload key are ready. This uploads the IPA for TestFlight processing; it does not submit an App Store release for review.

The workflow uses `macos-26-intel` and pins the installed Xcode 26.2 toolchain. A paid GitHub runner allowance or remaining included Actions minutes may be needed for this private repository. Builds are manual so pushes do not automatically start a Mac build.

## Signing secrets

Set these repository Actions secrets in **Settings → Secrets and variables → Actions**. Never commit any signing files, private keys or passwords.

| Secret | Value |
| --- | --- |
| `IOS_P12_BASE64` | Base64 of the Apple Distribution `.p12` containing its private key |
| `IOS_P12_PASSWORD` | Password for that `.p12` (not the Android upload-key password unless you deliberately set them equal) |
| `IOS_PROFILE_BASE64` | Base64 of `MySelfPayAppStore.mobileprovision` |
| `ASC_KEY_ID` | App Store Connect API key ID |
| `ASC_ISSUER_ID` | App Store Connect API Issuer ID |
| `ASC_PRIVATE_KEY_BASE64` | Base64 of the downloaded `AuthKey_<KEY_ID>.p8` |

The first three secrets are sufficient for `archive`. The last three are required only for `testflight`. Apple signing material is decoded into the runner's temporary directory, imported into a temporary keychain, and removed after the job. Secrets never enter build artifacts.

Existing local profile: `MySelfPay-AppStore`, expires **2027-10-14**. It must match team `73J498V493` and bundle ID `com.onesmarter.myselfpay`. If you regenerate the profile, keep those identifiers. The workflow reads the new UUID automatically.

## If you have not created an App Store Connect key

Open https://appstoreconnect.apple.com/ → **Users and Access → Integrations → App Store Connect API**. An Account Holder may need to enable API access first. Create a **team key** with the **App Manager** role, download its `.p8`, and record the Key ID and Issuer ID. Store the private file securely. Apple permits downloading the private key only once; if an old key cannot be recovered, create a new one rather than sharing another person's credentials.

Create an iOS app record for **MySelfPay** in App Store Connect using bundle ID `com.onesmarter.myselfpay` before uploading. Pick a unique SKU such as `myselfpay-ios`. Use a new build number for every successful upload; leave the workflow build-number field empty to use its Actions run number, or set a larger number if needed.

## TestFlight and App Store checks

Test on a real iPhone through TestFlight: SMS code autofill, guest search, member sign-in, search → results → Back, center sign-in, location opt-in, links/phone/email, account deletion, request booking and cancellation. No real booking should be made without the tester's authorization.

The current profile has **no APNs entitlement**. In-app request updates work through the website; iOS background push delivery is not implemented in this initial project. Enabling it requires an APNs-enabled App ID/profile and a server-side device-token/push integration. Android's periodic background polling is not used on iOS.

Complete App Store screenshots, support/privacy URLs, App Privacy answers reflecting the website/backend's account/location/health-related request data, export-compliance questions and review access before submitting. The included privacy manifest declares the app's use of UserDefaults for navigation preferences. It does not replace App Store Connect's privacy disclosure or guarantee App Review acceptance.

Sources: [Apple SDK requirements](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a/), [Apple build upload guide](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds), [GitHub Apple signing guide](https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/sign-xcode-applications).
