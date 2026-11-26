# TRANSOVIA ERP

Business management web app for **TRANSOVIA – Legal Translation Services, Puthanathani**.
Jobs, estimates, cash memos, payments (Cash / UPI / Card), customers, expenses, staff attendance & payroll,
inventory, freelancers, appointments, doorstep deliveries, reports, WhatsApp messages and a customer tracking page.

It installs on phones and computers like an app (Add to Home screen), works offline, and needs no paid server.

## Where the data is saved

| Mode | When | Where the data lives |
|---|---|---|
| **Device-only** | `firebase-config.js` is `null` (as delivered) | Only in the browser of the one device being used. For trial only. |
| **Cloud + device** | Firebase config pasted in | In the business's own Google **Firebase / Cloud Firestore** project, plus an offline copy on every signed-in phone/computer that syncs automatically. |

The app always shows the current mode at the top right (On this device / Synced / Offline · saved on device) and in **Settings → Data & storage**.

## Connect the cloud (one time, ~15 minutes)

1. Sign in to <https://console.firebase.google.com> with the **business's Google account** → *Add project* (e.g. `transovia-erp`). Google Analytics is not needed.
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database →** location `asia-south1 (Mumbai)` → *production mode*.
4. **Firestore → Rules:** replace everything with the contents of [`firestore.rules`](firestore.rules) → **Publish**.
5. **Project settings (gear) → Your apps → Web (`</>`)** → register app → copy the `firebaseConfig` object.
6. Paste it into [`firebase-config.js`](firebase-config.js) in place of `null`, commit.
7. **Authentication → Settings → Authorized domains →** add the website domain (e.g. `kkhmstorage.github.io`).
8. Open the app → *Create the owner account* → then **Settings → Users & access → Add user** for each staff member.

Everything above fits in Firebase's free **Spark** plan for a single office (no card needed).
Moving trial data: in device mode download a backup (Settings → Data & storage), connect the cloud, sign in as owner, then *Restore from backup*.

## Roles

| Role | Can use |
|---|---|
| Owner / Admin | Everything, settings, users, delete |
| Front desk | Dashboard, jobs, new job, customers, payments, appointments, stock, deliveries |
| Accountant | Jobs, payments, expenses, staff & payroll, freelancers, stock, reports |
| Delivery staff | Doorstep deliveries, cash collection, mark delivered |

Permissions are enforced by `firestore.rules` on Google's servers, not only in the app.

## Files

```
index.html            app page
styles.css            design
js/                   app code (no build step)
firebase-config.js    cloud connection (null = device-only)
firestore.rules       security rules to publish in Firebase
track.html            public "track my document" page (cloud mode)
sw.js, manifest       offline + install as app
```

## Notes

* WhatsApp messages open WhatsApp with the text ready; staff tap *Send*. Fully automatic sending would need the paid WhatsApp Business API.
* Document scans are linked from Google Drive (paste the folder link on the job). Firebase file storage needs a paid plan, so it is not used.
* The app loads the last 13 months of jobs and payments for speed; older records stay in the cloud and in backup files.
* GST is off (Cash Memo). Turn on in Settings → Business when registered; bills then print as Tax Invoice with GSTIN.
