import React, { useEffect, useState } from 'react';
import {
  collection, getDocs,
  doc, updateDoc, setDoc, serverTimestamp
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import Layout from '../../components/Layout';
import { authSecundaria, db } from '../../firebase';

const FORM_DEFAULT = {
  nombre: '',
  email_admin: '',
  password_admin: '',
  plan: 'basic',
  sucursales_count: 1,
  fecha_vencimiento: '',
};

const TenantsPage = () => {
  const [tenants, setTenants] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [creando, setCreando] = useState(false);
  const [form, setForm] = useState({ ...FORM_DEFAULT });

  useEffect(() => {
    cargarTenants();
  }, []);

  const cargarTenants = async () => {
    try {
      const snap = await getDocs(collection(db, 'tenants'));
      setTenants(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setCargando(false);
    }
  };

  const toggleActivo = async (tenant) => {
    try {
      await updateDoc(doc(db, 'tenants', tenant.id), { activo: !tenant.activo });
      setTenants(prev => prev.map(t => t.id === tenant.id ? { ...t, activo: !t.activo } : t));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    if (form.password_admin.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (!form.fecha_vencimiento) {
      alert('Debes seleccionar una fecha de vencimiento');
      return;
    }
    setCreando(true);
    try {
      const tenantId = form.nombre.toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 30);

      const credencial = await createUserWithEmailAndPassword(authSecundaria, form.email_admin, form.password_admin);
      const uid = credencial.user.uid;

      await setDoc(doc(db, 'tenants', tenantId), {
        id: tenantId,
        nombre: form.nombre,
        email_admin: form.email_admin,
        admin_uid: uid,
        plan: form.plan,
        sucursales_count: parseInt(form.sucursales_count),
        fecha_vencimiento: new Date(form.fecha_vencimiento),
        activo: true,
        creado_en: serverTimestamp(),
      });

      await setDoc(doc(db, 'usuarios_roles', uid), {
        uid,
        rol: 'admin',
        tenant_id: tenantId,
        email: form.email_admin,
        creado_en: serverTimestamp(),
      });

      setMostrarForm(false);
      setForm({ ...FORM_DEFAULT });
      cargarTenants();
      alert(`✅ Empresa creada correctamente.\n\nCredenciales del admin:\nEmail: ${form.email_admin}\nContraseña: ${form.password_admin}\n\nGuarda estas credenciales para entregarlas al cliente.`);
    } catch (e) {
      console.error(e);
      alert('Error al crear empresa: ' + e.message);
    } finally {
      setCreando(false);
    }
  };

  const formatearFecha = (ts) => {
    if (!ts) return '—';
    const fecha = ts.toDate ? ts.toDate() : new Date(ts);
    return fecha.toLocaleDateString('es-CA', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const estaVencido = (tenant) => {
    if (!tenant.fecha_vencimiento) return false;
    const venc = tenant.fecha_vencimiento.toDate ? tenant.fecha_vencimiento.toDate() : new Date(tenant.fecha_vencimiento);
    return venc < new Date();
  };

  const diasRestantes = (tenant) => {
    if (!tenant.fecha_vencimiento) return null;
    const venc = tenant.fecha_vencimiento.toDate ? tenant.fecha_vencimiento.toDate() : new Date(tenant.fecha_vencimiento);
    const diff = Math.ceil((venc - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <Layout titulo="Empresas">
      <div style={styles.toolbar}>
        <span style={styles.contador}>{tenants.length} empresas</span>
        {!mostrarForm && (
          <button onClick={() => setMostrarForm(true)} style={styles.btnNuevo}>+ Nueva empresa</button>
        )}
      </div>

      {mostrarForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitulo}>Nueva empresa</h3>
          <p style={styles.formSub}>Se creará automáticamente el usuario admin para esta empresa.</p>
          <form onSubmit={handleCrear}>
            <div style={styles.formGrid}>
              <div style={styles.campo}>
                <label style={styles.label}>Nombre de la empresa *</label>
                <input style={styles.input} value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} placeholder="Supermercado XYZ" required />
              </div>
              <div style={styles.campo}>
                <label style={styles.label}>Email del admin *</label>
                <input style={styles.input} type="email" value={form.email_admin} onChange={e => setForm({...form, email_admin: e.target.value})} placeholder="admin@supermercadoxyz.com" required />
              </div>
              <div style={styles.campo}>
                <label style={styles.label}>Contraseña del admin *</label>
                <input style={styles.input} type="text" value={form.password_admin} onChange={e => setForm({...form, password_admin: e.target.value})} placeholder="Mínimo 6 caracteres" required />
              </div>
              <div style={styles.campo}>
                <label style={styles.label}>Plan</label>
                <select style={styles.input} value={form.plan} onChange={e => setForm({...form, plan: e.target.value})}>
                  <option value="basic">Basic</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>
              <div style={styles.campo}>
                <label style={styles.label}>Número de sucursales</label>
                <input style={styles.input} type="number" min="1" value={form.sucursales_count} onChange={e => setForm({...form, sucursales_count: e.target.value})} />
              </div>
              <div style={styles.campo}>
                <label style={styles.label}>Fecha de vencimiento *</label>
                <input style={styles.input} type="date" value={form.fecha_vencimiento} onChange={e => setForm({...form, fecha_vencimiento: e.target.value})} required />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" style={styles.btnGuardar} disabled={creando}>
                {creando ? 'Creando empresa...' : 'Crear empresa'}
              </button>
              <button type="button" onClick={() => { setMostrarForm(false); setForm({ ...FORM_DEFAULT }); }} style={styles.btnCancelar}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={styles.card}>
        {cargando ? (
          <div style={styles.loading}>Cargando empresas...</div>
        ) : tenants.length === 0 ? (
          <div style={styles.loading}>No hay empresas registradas</div>
        ) : (
          <table style={styles.tabla}>
            <thead>
              <tr>
                <th style={styles.th}>Empresa</th>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Plan</th>
                <th style={styles.th}>Sucursales</th>
                <th style={styles.th}>Vencimiento</th>
                <th style={styles.th}>Estado</th>
                <th style={styles.th}>Registro</th>
                <th style={styles.th}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map(tenant => {
                const vencido = estaVencido(tenant);
                const dias = diasRestantes(tenant);
                return (
                  <tr key={tenant.id} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={styles.tenantNombre}>{tenant.nombre}</div>
                      <div style={styles.tenantEmail}>{tenant.email_admin}</div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.idBadge}>{tenant.id}</span>
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.planPill,
                        background: tenant.plan === 'enterprise' ? '#ede8f5' : tenant.plan === 'pro' ? '#fef9e7' : '#F5F3F0',
                        color: tenant.plan === 'enterprise' ? '#5b3f8a' : tenant.plan === 'pro' ? '#c89c20' : '#6B6B6B',
                      }}>
                        {tenant.plan}
                      </span>
                    </td>
                    <td style={styles.td}>{tenant.sucursales_count || 0}</td>
                    <td style={styles.td}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: vencido ? '#C8102E' : dias <= 30 ? '#c89c20' : '#15803d' }}>
                        {formatearFecha(tenant.fecha_vencimiento)}
                      </div>
                      {dias !== null && (
                        <div style={{ fontSize: 11, color: vencido ? '#C8102E' : '#6B6B6B', marginTop: 2 }}>
                          {vencido ? '⛔ Vencido' : dias <= 30 ? `⚠️ ${dias} días` : `✅ ${dias} días`}
                        </div>
                      )}
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.estadoPill,
                        background: tenant.activo && !vencido ? '#dcfce7' : '#f5f5f5',
                        color: tenant.activo && !vencido ? '#15803d' : '#6B6B6B',
                      }}>
                        {tenant.activo && !vencido ? 'Activa' : vencido ? 'Vencida' : 'Inactiva'}
                      </span>
                    </td>
                    <td style={styles.td}>{formatearFecha(tenant.creado_en)}</td>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                        <button
                          onClick={() => toggleActivo(tenant)}
                          style={{
                            ...styles.btnToggle,
                            background: tenant.activo ? '#fef2f4' : '#dcfce7',
                            color: tenant.activo ? '#C8102E' : '#15803d',
                          }}
                        >
                          {tenant.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
};

const styles = {
  toolbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  contador: { fontSize: 13, color: '#6B6B6B' },
  btnNuevo: { padding: '10px 20px', background: '#1a1a2e', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  formCard: { background: 'white', borderRadius: 14, padding: 24, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  formTitulo: { fontSize: 16, fontWeight: 700, color: '#0F0F0F', marginBottom: 4, marginTop: 0 },
  formSub: { fontSize: 13, color: '#6B6B6B', marginBottom: 16 },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 16 },
  campo: {},
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: '#6B6B6B', marginBottom: 5 },
  input: { width: '100%', padding: '9px 12px', fontSize: 14, borderRadius: 8, border: '1.5px solid rgba(0,0,0,0.1)', background: '#F5F3F0', boxSizing: 'border-box', outline: 'none' },
  btnGuardar: { padding: '11px 24px', background: '#1a1a2e', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  btnCancelar: { padding: '11px 24px', background: '#F5F3F0', color: '#6B6B6B', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  card: { background: 'white', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  loading: { textAlign: 'center', padding: 40, color: '#6B6B6B' },
  tabla: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '10px 14px', fontSize: 11, fontWeight: 600, color: '#6B6B6B', background: '#F5F3F0', borderBottom: '1px solid rgba(0,0,0,0.08)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  tr: { borderBottom: '1px solid rgba(0,0,0,0.06)' },
  td: { padding: '12px 14px', fontSize: 13, color: '#0F0F0F', verticalAlign: 'middle' },
  tenantNombre: { fontSize: 13, fontWeight: 600 },
  tenantEmail: { fontSize: 11, color: '#6B6B6B', marginTop: 2 },
  idBadge: { fontFamily: 'monospace', fontSize: 11, background: '#F5F3F0', padding: '2px 8px', borderRadius: 6 },
  planPill: { padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 },
  estadoPill: { padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 },
  btnToggle: { padding: '6px 12px', borderRadius: 8, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer' },
};

export default TenantsPage;