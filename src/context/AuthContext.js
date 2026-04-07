import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [esSuperAdmin, setEsSuperAdmin] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const allDocs = await getDocs(collection(db, 'super_admins'));
          const superAdminDoc = allDocs.docs.find(d => d.data().uid === user.uid);
          if (superAdminDoc) {
            setUsuario(user);
            setEsSuperAdmin(true);
          } else {
            await signOut(auth);
          }
        } catch (e) {
          console.error('Error:', e);
        }
      } else {
        setUsuario(null);
        setEsSuperAdmin(false);
      }
      setCargando(false);
    });
    return unsub;
  }, []);

  const cerrarSesion = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ usuario, esSuperAdmin, cargando, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
};