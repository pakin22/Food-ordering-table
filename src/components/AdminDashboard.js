import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebaseConfig';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
// ติดตั้งเพิ่มเติมด้วย: npm install recharts
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, 
  ResponsiveContainer, Cell, CartesianGrid 
} from 'recharts';

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setOrders(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // คำนวณเมนูขายดี 5 อันดับ
  const topSellers = useMemo(() => {
    const counts = {};
    orders.filter(o => o.status === 'completed').forEach(order => {
      order.items?.forEach(item => {
        counts[item.name] = (counts[item.name] || 0) + (item.quantity || 1);
      });
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [orders]);

  if (loading) return <div style={dashStyles.loading}>กำลังวิเคราะห์ข้อมูล...</div>;

  return (
    <div style={dashStyles.wrapper}>
      {/* ส่วนบน: สถิติย่อย */}
      <div style={dashStyles.statGrid}>
        <div style={dashStyles.miniCard}>
          <div style={{...dashStyles.iconBox, background: '#EBF8FF'}}><ShoppingBag size={20} color="#3182CE"/></div>
          <div>
            <div style={dashStyles.miniLabel}>ออเดอร์ทั้งหมดวันนี้</div>
            <div style={dashStyles.miniValue}>{orders.length} <small>รายการ</small></div>
          </div>
        </div>
        <div style={dashStyles.miniCard}>
          <div style={{...dashStyles.iconBox, background: '#F0FFF4'}}><TrendingUp size={20} color="#38A169"/></div>
          <div>
            <div style={dashStyles.miniLabel}>อัตราการทำอาหารเสร็จ</div>
            <div style={dashStyles.miniValue}>
              {orders.length > 0 ? ((orders.filter(o => o.status === 'completed').length / orders.length) * 100).toFixed(0) : 0}%
            </div>
          </div>
        </div>
      </div>

      {/* ส่วนกลาง: กราฟ */}
      <div style={dashStyles.chartSection}>
        <div style={dashStyles.chartCard}>
          <div style={dashStyles.cardHeader}>
            <BarChart3 size={20} color="#4A5568" />
            <h3 style={dashStyles.cardTitle}>5 อันดับเมนูขายดี (ยอดสั่งซื้อ)</h3>
          </div>
          <div style={{ height: 350, marginTop: '20px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSellers} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F7FAFC" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#718096'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#718096'}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  cursor={{fill: '#F7FAFC'}}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                  {topSellers.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3182CE', '#4299E1', '#63B3ED', '#90CDF4', '#BEE3F8'][index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const dashStyles = {
  wrapper: { animation: 'fadeIn 0.4s ease-out' },
  statGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' },
  miniCard: { background: '#FFF', padding: '24px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', border: '1px solid #E2E8F0' },
  iconBox: { padding: '12px', borderRadius: '12px' },
  miniLabel: { fontSize: '13px', color: '#718096', fontWeight: '600' },
  miniValue: { fontSize: '24px', fontWeight: '800', color: '#2D3748' },
  chartSection: { display: 'grid', gridTemplateColumns: '1fr', gap: '24px' },
  chartCard: { background: '#FFF', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '10px' },
  cardTitle: { margin: 0, fontSize: '18px', fontWeight: '700', color: '#2D3748' },
  loading: { padding: '100px', textAlign: 'center', color: '#718096' }
};

export default AdminDashboard;