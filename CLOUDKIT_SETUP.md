# CloudKit Setup

This app is ready to run on iPhone as a static web app and can back up data to iCloud Drive manually.

For true automatic iCloud syncing across devices, you need:

1. An Apple Developer account.
2. A CloudKit container created in App Store Connect / Certificates, IDs & Profiles.
3. The CloudKit web token and container identifier.
4. A hosted HTTPS version of this app.

After you have those, the next code step is:

- add the CloudKit JS script
- replace the current local-only storage adapter with CloudKit record reads/writes
- wire sign-in status and sync conflict handling

Until then, the safest iCloud workflow is:

1. Open the app on iPhone in Safari.
2. Tap `Export backup`.
3. Save the JSON file to `iCloud Drive`.
4. On another device, use `Import backup` to restore it.
