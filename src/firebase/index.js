import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCIwYY2pIaRHATxxp0r0f5myFV23oxrQfE",
  authDomain: "loyalty-camp.firebaseapp.com",
  databaseURL: "https://loyalty-camp-default-rtdb.firebaseio.com",
  projectId: "loyalty-camp",
  storageBucket: "loyalty-camp.firebasestorage.app",
  messagingSenderId: "509358830444",
  appId: "1:509358830444:web:0420b7b6def8b5085a7949"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Segunda instancia para crear usuarios sin afectar la sesión actual
const appSecundaria = getApps().find(a => a.name === 'secundaria') || 
  initializeApp(firebaseConfig, 'secundaria');

export const auth = getAuth(app);
export const authSecundaria = getAuth(appSecundaria);
export const db = getFirestore(app);

export default app;