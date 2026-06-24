// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyB25Uro_nz7aQEwJ5wJ6VJbPJhfLm0xPQk",
  authDomain: "qr-p-42817.firebaseapp.com",
  projectId: "qr-p-42817",
  storageBucket: "qr-p-42817.firebasestorage.app",
  messagingSenderId: "71460419392",
  appId: "1:71460419392:web:fe9fe8e2312261f67faca5",
  measurementId: "G-C2TRH3DGZE"
};

// 1. Initialize Firebase App
const app = initializeApp(firebaseConfig);

// 2. Initialize Services และ Export ออกไปใช้งาน
export const db = getFirestore(app);
export const storage = getStorage(app);