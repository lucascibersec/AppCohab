import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDQoIWJRs2bykJPiadaniJteavMYXSA_Ug",
  authDomain: "cohab-facilite.firebaseapp.com",
  // URL copiada do seu console
  databaseURL: "https://cohab-facilite-default-rtdb.firebaseio.com", 
  projectId: "cohab-facilite",
  storageBucket: "cohab-facilite.firebasestorage.app",
  messagingSenderId: "388905725256",
  appId: "1:388905725256:web:821750b54b86f20d2ad77d",
  measurementId: "G-VPK88RRJQJ"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);