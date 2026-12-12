# Firebase setup for Shifa Clinic

Use a Firebase **Spark** project for the shared clinic database. Start with fictional patient data and test on a separate project before connecting a deployment used by the clinic.

## Create the project

1. In the [Firebase console](https://console.firebase.google.com/), create a project on the **Spark** plan and add a **Web app**.
2. Open **Firestore Database**, create the default database in **Production mode**, and choose a location near the clinic, such as **Mumbai (`asia-south1`)**. The database location is set at creation.
3. Open **Authentication → Sign-in method** and enable **Google**. In **Authentication → Settings → Authorized domains**, add `localhost` for local testing and the hostname of the deployed app for staff access.
4. From this repository, deploy the supplied rules to the exact project you intend to use.

   ```sh
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

5. Copy `.env.example` to `.env.local` and fill in the four fields from **Project settings → Your apps → SDK setup and configuration**. Restart Vite with `npm run dev` and use `http://localhost:5173` for sign-in. Use the Firebase web configuration values. Keep service account credentials outside the app and repository.

For GitHub Pages, add the four `VITE_FIREBASE_*` values as repository **Actions variables**, then run the existing deployment workflow. Add the Pages hostname to Firebase Authentication's authorized domains.

## Approve the first administrator and other staff

In the Firestore console, create collection `staff` and add a document whose ID is the administrator's **lowercase Google account email**. Set the fields below with the indicated types.

| Field | Type | Example |
|---|---|---|
| `displayName` | string | Clinic Administrator |
| `role` | string | `frontdesk` |
| `active` | boolean | `true` |
| `admin` | boolean | `true` |

Sign in using that Google account. **Staff** lets an administrator add a Doctor or Front Desk member by email and deactivate or reactivate their access. Use distinct doctor display names because appointments currently identify the assigned doctor by name. Administrator access is set separately through the Firebase console.

The app has a sign-in screen for approved staff and automatically signs out unapproved Google accounts. The Firestore rules deny all clinic data unless an active staff record matches the verified Google email. With automatic Firebase Auth user creation enabled, a rejected Google account can still appear in Firebase Authentication. To stop those records from being created, turn off end-user account creation under **Authentication → Settings → User actions** and provision staff in Firebase Authentication before their first Google sign-in. Test that flow with an approved account before enabling it for the clinic. Adding an email to the app's Staff list approves data access and does not provision a Firebase Auth account.

## Verify before going live

- Sign in with a Doctor, Front Desk, and an unapproved Google account. Check that doctors can save notes and prescriptions, Front Desk can save vitals and only read prescriptions, and unapproved accounts cannot load patient data. Deactivate a test member and check access again.
- From two browsers, register fictional patients and book a visit for the same patient and date. Check that OP numbers remain unique and the booking stays a single visit.
- Plan backups and test a restore before entering real records. Firebase's managed backup and export features require billing. For Spark, arrange a separate encrypted, access-controlled backup process using trusted administrative tooling.
- The cloud database starts empty. Existing browser records and the local demo credentials stay on the device. If the clinic has real records to keep, back them up and plan a one-time migration. Cloud clinical notes belong in the separate `clinicalNotes` collection, visit IDs use `patientId_YYYY-MM-DD`, and `counters/patient.lastNumber` should match the highest imported OP number.

To run the local demo for development, leave the Firebase fields blank and set `VITE_ENABLE_LOCAL_DEMO=true` in `.env.local`. Production builds with missing Firebase configuration show a setup message.
