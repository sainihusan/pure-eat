// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAxx8Uee8XoB6gWk1iPxl8cgJqTMgbCRNE",
  authDomain: "pure-eat-tiffin.firebaseapp.com",
  projectId: "pure-eat-tiffin",
  storageBucket: "pure-eat-tiffin.appspot.com",
  messagingSenderId: "989952856155",
  appId: "1:989952856155:web:6d8072d7505206390baf7e",
  measurementId: "G-3NJ5RSX6XV"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { db };
