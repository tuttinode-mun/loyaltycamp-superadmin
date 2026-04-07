import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import Layout from '../../components/Layout';

const StatCard = ({ titulo, valor, emoji, color }) => (
  <div style={{ ...styles.statCard, borderLeft: `4px solid ${color}` }}>
    <div style={styles.statEmoji}>{emoji}</div>
    <div style={styles.statVal}>{valor}</div>
    <div style={styles.statTitulo}>{titulo}</div>
  </div>
);

const DashboardPage = () => {
  const [stats, setStats] = useState({
    totalTenants: 0,
    totalClientes: 0,
    totalTransacciones: 0,
    totalPuntos: 0,
  });
  const [tenants, setTenants] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const tenantsSnap = await getDocs(collection(db, 'tenants'));
        const tenantsData = tenantsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setTenants(tenantsData);

        const clientesSnap = await getDocs(collection(db, 'clientes'));
        const clientes = clientesSnap.docs.map(d => d.data());
        const totalPuntos = clientes.reduce((acc, c) => acc + (c.puntos_vigentes || 0), 0);

        const transSnap = await getDocs(collection(db, 'transacciones'));

        setStats({
          totalTenants: tenantsData.length,
          totalClientes: clientes.length,
          totalTransacciones: transSnap.size,
          totalPuntos,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  const formatearFecha = (ts) => {
    if (!ts) return '—';
    const fecha = ts.toDate ? ts.toDate() : new Date(ts);
    return fecha.toLocaleDateString('es-CA', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <Layout titulo="Super Admin Dashboard">
      {cargando ? (
        <div style={styles.loading}>Cargando datos...</div>
      ) : (
        <>
          <div style={styles.statsGrid}>
            <StatCard titulo="Empresas activas" valor={stats.totalTenants} emoji="🏢" color="#6366f1" />
            <StatCard titulo="Total clientes" valor={stats.totalClientes} emoji="👥" color="#C8102E" />
            <StatCard titulo="Transacciones" valor={stats.totalTransacciones} emoji="💳" color="#3b82f6" />
            <StatCard titulo="Puntos en circulación" valor={stats.totalPuntos.toLocaleString()} emoji="⭐" color="#F5C842" />
          </div>

          <div style={styles.card}>
            <h2 style={styles.cardTitulo}>Empresas registradas</h2>
            <table style={styles.tabla}>
              <thead>
                <tr>
                  <th style={styles.th}>Empresa</th>
                  <th style={styles.th}>Plan</th>
                  <th style={styles.th}>Sucursales</th>
                  <th style={styles.th}>Estado</th>
                  <th style={styles.th}>Registro</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map(tenant => (
                  <tr key={tenant.id} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={styles.tenantNombre}>{tenant.nombre}</div>
                      <div style={styles.tenantEmail}>{tenant.email_admin}</div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.planPill}>{tenant.plan || 'basic'}</span>
                    </td>
                    <td style={styles.td}>{tenant.sucursales_count || 0}</td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.estadoPill,
                        background: tenant.activo ? '#dcfce7' : '#f5f5f5',
                        color: tenant.activo ? '#15803d' : '#6B6B6B',
                      }}>
                        {tenant.activo ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td style={styles.td}>{formatearFecha(tenant.creado_en)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Layout>
  );
};

const styles = {
  loading: { textAlign: 'center', padding: 40, color: '#6B6B6B' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 },
  statCard: { background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  statEmoji: { fontSize: 28, marginBottom: 8 },
  statVal: { fontSize: 28, fontWeight: 800, color: '#0F0F0F', marginBottom: 4 },
  statTitulo: { fontSize: 13, color: '#6B6B6B' },
  card: { background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  cardTitulo: { fontSize: 16, fontWeight: 700, color: '#0F0F0F', marginBottom: 16, marginTop: 0 },
  tabla: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 600, color: '#6B6B6B', background: '#F5F3F0', borderBottom: '1px solid rgba(0,0,0,0.08)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  tr: { borderBottom: '1px solid rgba(0,0,0,0.06)' },
  td: { padding: '12px', fontSize: 13, color: '#0F0F0F' },
  tenantNombre: { fontSize: 13, fontWeight: 600 },
  tenantEmail: { fontSize: 11, color: '#6B6B6B', marginTop: 2 },
  planPill: { padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: '#ede8f5', color: '#5b3f8a' },
  estadoPill: { padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 },
};

export default DashboardPage;