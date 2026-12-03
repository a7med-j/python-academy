# Python Academy | أكاديمية بايثون

A bilingual Arabic/English beginner Python learning website.

## Included in this starter
- Responsive Arabic RTL / English LTR interface.
- Firebase Email/Password authentication.
- Realtime Database student progress storage.
- Twelve introductory Python lessons.
- In-browser Python execution powered by Pyodide 0.28.2.

## 1. Configure Firebase
1. Open Firebase Console and select your **Python Academy** project.
2. Register a Web app if you have not already.
3. Copy the web app configuration into `js/firebase-config.js`.
4. Ensure Authentication > Sign-in method > Email/Password is enabled.
5. In Realtime Database > Rules, review and publish `database.rules.json`.

**Important:** These starter rules protect each student's record from other users, but they do not prevent a student from changing their own points or completion values using browser tools. Do not use client-written points as trusted rewards in a public competition. A later secure version should award points through a trusted backend (Cloud Functions / server).

## 2. Run locally
Open the repository with a local static server (for example VS Code Live Server). Some browsers restrict module/CDN features when opening files directly.

## 3. Publish with GitHub Pages
Repository Settings > Pages > Deploy from a branch > main > /(root) > Save.
Your site will be published at `https://a7med-j.github.io/python-academy/` after GitHub finishes deployment.

## Notes
- Pyodide downloads its Python runtime on first use; the first run can take a little time and requires internet access.
- Code execution happens in the browser. Do not treat this as a hardened sandbox for hostile code.
- Never commit Firebase Admin SDK service-account credentials or passwords.
