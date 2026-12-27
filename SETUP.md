# JobInterviewAI — local setup

Use Node 22.12+ or 24. Keep the original project and its environment files backed up.
Copy your own client/.env and server/.env into the corresponding folders locally.
Never put server credentials in client/.env or commit either file.

1. In client/.env set VITE_FIREBASE_APIKEY for the Firebase project in client/src/utils/firebase.js (interview-pilot-4785d). If using another project, update the web configuration there and set FIREBASE_PROJECT_ID on the server to match. Enable Google sign-in and authorize localhost in Firebase. Leave VITE_API_URL unset locally.
2. In server/.env set MONGO_URL to your MongoDB connection string and JWT_SECRET to a private random value. For local development use PORT=8000, CLIENT_ORIGIN=http://localhost:5173, NODE_ENV=development and CROSS_SITE_COOKIE=false.
3. In one terminal run `cd server && npm ci && npm run dev`. In another terminal from the project root run `cd client && npm ci && npm run dev`. Open http://localhost:5173.
4. Click Start Interview, sign in, refresh and confirm your profile remains visible. Log out and refresh again. The guest response from /api/user/current-user is JSON null. Protected endpoints require a session.
5. For AI interviews set OPENROUTER_API_KEY on the server. For payments configure RAZORPAY_API_ID and RAZORPAY_API_SECRET on the server and VITE_RAZORPAY_KEY_ID on the client. Use test credentials during development.

## Deployment

Deploy the client and server together because the login payload and logout method changed. Use HTTPS and NODE_ENV=production. Set CLIENT_ORIGIN to your exact frontend origin without a trailing slash. Set VITE_API_URL before building to your API origin, or an empty string for a same-origin /api reverse proxy. No old Render URLs are used. For separate sites such as two onrender.com subdomains set CROSS_SITE_COOKIE=true. Browsers may block third-party cookies, so prefer a same-origin proxy. Authorize the deployed frontend domain in Firebase.

Run `npm test` inside server for isolated session tests with fake user data and `npm run build` inside client for the production build. The tests do not contact real accounts or exercise payments, AI interviews or a live database.

## Quick start on a Mac

Unzip to a separate folder. Stop any old local servers on ports 5173 and 8000. From the extracted root run `bash start-mac.sh`. The script copies missing .env files from ~/Documents/JobInterviewAI into this copy, leaves existing files alone, installs packages, starts local services and opens the browser. Stop with Control+C. Keep this folder private after running it. Never share a ZIP containing your local credentials.

The sign-in button now opens a Google popup. Allow popups for localhost. The frontend sends a Firebase ID token to the backend, and a session cookie restores the sign-in on refresh. Use the matching frontend and backend together.
