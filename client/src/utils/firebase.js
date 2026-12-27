import { initializeApp } from "firebase/app";
import { getAuth,GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "interview-pilot-4785d.firebaseapp.com",
  projectId: "interview-pilot-4785d",
  storageBucket: "interview-pilot-4785d.firebasestorage.app",
  messagingSenderId: "348306316482",
  appId: "1:348306316482:web:eeaf6024d6e3f01e526f5b",
  measurementId: "G-KC0WTPMEKX"
};
const app = firebaseConfig.apiKey ? initializeApp(firebaseConfig) : null;

const auth=app ? getAuth(app) : null;
const provider=new GoogleAuthProvider();
export {auth,provider};