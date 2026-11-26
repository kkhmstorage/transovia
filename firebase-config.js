// ─────────────────────────────────────────────────────────────────────────────
//  CLOUD CONNECTION
//  While this is `null`, the app runs in DEVICE-ONLY mode: data is saved only in
//  the browser of the device being used.
//
//  To save data in the cloud (shared by all staff, works offline, syncs):
//   1. Create a Firebase project with the BUSINESS's Google account
//      (https://console.firebase.google.com) → add a Web app.
//   2. Copy the config object Firebase shows and paste it below instead of null.
//   3. Turn on Authentication → Email/Password, create a Firestore database,
//      and publish the rules from firestore.rules.
//  Full steps: see the user guide.
// ─────────────────────────────────────────────────────────────────────────────
export const firebaseConfig = null;

/* Example — replace with the real values from Firebase:
export const firebaseConfig = {
  apiKey: "AIza....",
  authDomain: "transovia-erp.firebaseapp.com",
  projectId: "transovia-erp",
  storageBucket: "transovia-erp.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
*/
