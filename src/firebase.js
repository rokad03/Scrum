import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyBNwgNs2Y0oDj5fEMMl9i46PEYrco7u55s",
  authDomain: "notes-sharing-1b51f.firebaseapp.com",
  projectId: "notes-sharing-1b51f",
  storageBucket: "notes-sharing-1b51f.firebasestorage.app",
  messagingSenderId: "651936112092",
  appId: "1:651936112092:web:5578a01e295b0d3b078319",
  measurementId: "G-ZX3TM1FKK3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
export { db, auth };