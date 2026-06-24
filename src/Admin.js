import React, { useEffect, useState, useRef } from 'react';
import { db } from './firebaseConfig';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { 
  Clock, CheckCircle2, ChefHat, Package, LayoutDashboard, 
  BarChart3, History, Monitor, TrendingUp, Users, LogOut 
} from 'lucide-react';
import { startOfDay } from 'date-fns';
// Import Sub-components
import Login from './components/Login';
import OrderCard from './components/OrderCard';
import MenuStockManager from './components/MenuStockManager';
import AdminDashboard from './components/AdminDashboard';
import AuditLogViewer from './components/AuditLogViewer';
import { Tablet } from 'lucide-react'; // เพิ่ม Tablet ใน list ของ lucide-react
import TableManager from './components/TableManager'; // Import เข้ามา
import OrderLedger from './components/OrderLedger';

function Admin() {
  // --- AUTH STATE ---
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const auth = getAuth();
  const today = startOfDay(new Date());
  // --- DATA STATE ---
  const [view, setView] = useState('orders');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [orders, setOrders] = useState([]);
  const [allOrdersForStats, setAllOrdersForStats] = useState([]);
  const prevOrderCount = useRef(0);

  // 1. ตรวจสอบสถานะการเข้าสู่ระบบ
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
    if (currentUser) {
      console.log("Current User UID:", currentUser.uid); // <--- เช็คค่านี้ใน Console
      setUser(currentUser);
    } else {
      setUser(null);
    }
    setAuthLoading(false);
  });
  return () => unsubscribe();
}, [auth]);

  // 2. ดึงข้อมูลออเดอร์ตามสถานะ (Pending/Completed)
  useEffect(() => {
    // ป้องกันการรัน Listener หากยังไม่ได้ Login
    if (!user) {
      setOrders([]);
      return;
    }

    const qOrders = query(
      collection(db, "orders"), 
      where("status", "==", orderStatus), 
      where("createdAt", ">=", today), // ดึงเฉพาะออเดอร์ที่สร้างตั้งแต่ 00:00 ของวันนี้
      orderBy("createdAt", "desc")
    );
    
    const unsubOrders = onSnapshot(qOrders, 
      (snap) => {
        const orderList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        // ระบบแจ้งเตือนเสียงเฉพาะออเดอร์ใหม่ในหน้า Pending
        if (orderStatus === 'pending' && orderList.length > prevOrderCount.current && prevOrderCount.current !== 0) {
          const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
          audio.play().catch(e => console.log("Audio play blocked by browser"));
        }
        prevOrderCount.current = orderList.length;
        setOrders(orderList);
      },
      (error) => {
        console.error("Orders Listener Error:", error);
      }
    );

    return () => unsubOrders();
  }, [orderStatus, user]);

  // 3. ดึงข้อมูลออเดอร์ทั้งหมดที่เสร็จแล้วเพื่อทำ Dashboard/Revenue
  useEffect(() => {
    if (!user) {
      setAllOrdersForStats([]);
      return;
    }

    const qStats = query(collection(db, "orders"), where("status", "==", "completed"));
    
    const unsubStats = onSnapshot(qStats, 
      (snap) => {
        setAllOrdersForStats(snap.docs.map(d => d.data()));
      },
      (error) => {
        console.error("Stats Listener Error:", error);
      }
    );

    return () => unsubStats();
  }, [user]);

  // คำนวณรายได้รวม
  const totalRevenue = allOrdersForStats.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  // --- UI RENDERING ---

  if (authLoading) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.pulseDot}></div>
        <p>กำลังตรวจสอบสิทธิ์เข้าถึง...</p>
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <div style={styles.container}>
      {/* Sidebar Navigation */}
      <aside style={styles.sidebar}>
        <div style={styles.logoSection}>
          <div style={styles.logoSquare}><ChefHat size={20} /></div>
          <div>
            <div style={styles.logoMain}>ครัวหอมแกงพารวย</div>
            <div style={styles.logoSub}>KITCHEN SYSTEM</div>
          </div>
        </div>

        <nav style={styles.navMenu}>
          <div style={styles.navLabel}>Management</div>
          <button onClick={() => setView('orders')} style={view === 'orders' ? styles.navItemActive : styles.navItem}>
             <LayoutDashboard size={18} />
             <span>ออเดอร์หน้าร้าน</span>
             {orders.length > 0 && orderStatus === 'pending' && (
               <span style={styles.navBadge}>{orders.length}</span>
             )}
          </button>

          <button onClick={() => setView('tables')} style={view === 'tables' ? styles.navItemActive : styles.navItem}>
            <Tablet size={18} />
            <span>โต๊ะอาหารและเช็คบิล</span>
          </button>


          <button onClick={() => setView('stock')} style={view === 'stock' ? styles.navItemActive : styles.navItem}>
             <Package size={18} />
             <span>สต็อกและเมนู</span>
          </button>

          <div style={styles.navLabel}>Analytics & Security</div>
          <button onClick={() => setView('analytics')} style={view === 'analytics' ? styles.navItemActive : styles.navItem}>
             <BarChart3 size={18} />
             <span>รายงานยอดขาย</span>
          </button>
          
          <button onClick={() => setView('ledger')} style={view === 'ledger' ? styles.navItemActive : styles.navItem}>
            <History size={18} />
            <span>บัญชีออเดอร์</span>
          </button>

          <button onClick={() => setView('logs')} style={view === 'logs' ? styles.navItemActive : styles.navItem}>
             <History size={18} />
             <span>ประวัติกิจกรรม</span>
          </button>

          <button onClick={handleLogout} style={{...styles.navItem, color: '#EF4444', marginTop: '20px'}}>
             <LogOut size={18} />
             <span>ออกจากระบบ</span>
          </button>
        </nav>
        
        <div style={styles.sidebarFooter}>
          <div style={styles.statusCard}>
             <div style={styles.pulseDot}></div>
             <span style={styles.statusText}>Admin: {user.email}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <header style={styles.topHeader}>
          <div style={styles.headerWelcome}>
            <h1 style={styles.pageTitle}>Dashboard ร้านอาหาร</h1>
            <p style={styles.pageSub}>วันนี้มี {allOrdersForStats.length} ออเดอร์ที่เสร็จสมบูรณ์</p>
          </div>
          
          <div style={styles.statsRow}>
            <div style={styles.miniStatCard}>
              <div style={{...styles.statIconBox, background: '#EBF8FF', color: '#3182CE'}}><TrendingUp size={20}/></div>
              <div>
                <div style={styles.statLabel}>ยอดขายวันนี้</div>
                <div style={styles.statValue}>฿{totalRevenue.toLocaleString()}</div>
              </div>
            </div>
            <div style={styles.miniStatCard}>
              <div style={{...styles.statIconBox, background: '#F0FFF4', color: '#38A169'}}><Users size={20}/></div>
              <div>
                <div style={styles.statLabel}>ลูกค้าทั้งหมด</div>
                <div style={styles.statValue}>{allOrdersForStats.length} รายการ</div>
              </div>
            </div>
          </div>
        </header>

        <div style={styles.contentWrapper}>
          {view === 'orders' && (
            <section style={styles.fadeIn}>
              <div style={styles.toolbar}>
                <div style={styles.tabGroup}>
                  <button 
                    onClick={() => setOrderStatus('pending')} 
                    style={orderStatus === 'pending' ? styles.tabActive : styles.tab}
                  >
                    <Clock size={16} /> <span>กำลังทำ</span>
                  </button>
                  <button 
                    onClick={() => setOrderStatus('completed')} 
                    style={orderStatus === 'completed' ? styles.tabActive : styles.tab}
                  >
                    <CheckCircle2 size={16} /> <span>เสิร์ฟแล้ว</span>
                  </button>
                </div>
                <div style={styles.monitorBadge}>
                   <Monitor size={14} /> <span>Live Tracking</span>
                </div>
              </div>

              {orders.length > 0 ? (
                <div style={styles.grid}>
                  {orders.map(order => (
                    <OrderCard key={order.id} order={order} styles={styles} />
                  ))}
                </div>
              ) : (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}><ChefHat size={40} /></div>
                  <h3 style={styles.emptyTitle}>ไม่มีออเดอร์ในขณะนี้</h3>
                </div>
              )}
            </section>
          )}
          {view === 'tables' && <TableManager styles={styles} />} {/* เพิ่มบรรทัดนี้ */}
          {view === 'stock' && <MenuStockManager styles={styles} />}
          {view === 'analytics' && <AdminDashboard styles={styles} />}
          {view === 'logs' && <AuditLogViewer styles={styles} />}
          {view === 'ledger' && <OrderLedger styles={styles} />}
        </div>
      </main>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(56, 161, 105, 0.4); } 70% { box-shadow: 0 0 0 8px rgba(56, 161, 105, 0); } 100% { box-shadow: 0 0 0 0 rgba(56, 161, 105, 0); } }
      `}</style>
    </div>
  );
}

const styles = {
  container: { display: 'flex', minHeight: '100vh', background: '#F8FAFC', color: '#1E293B', fontFamily: "'Kanit', sans-serif" },
  sidebar: { width: '280px', background: '#FFF', borderRight: '1px solid #E2E8F0', padding: '30px 20px', position: 'fixed', height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 100 },
  logoSection: { display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '35px', padding: '0 10px' },
  logoSquare: { width: '42px', height: '42px', background: 'linear-gradient(135deg, #3182CE 0%, #2B6CB0 100%)', color: '#FFF', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  logoMain: { fontSize: '15px', fontWeight: '900', color: '#1A365D' },
  logoSub: { fontSize: '10px', color: '#718096' },
  navMenu: { flex: 1 },
  navLabel: { fontSize: '11px', fontWeight: '800', color: '#94A3B8', marginBottom: '10px', marginTop: '25px', textTransform: 'uppercase' },
  navItem: { display: 'flex', alignItems: 'center', gap: '12px', width: '100%', border: 'none', background: 'transparent', padding: '14px', borderRadius: '14px', cursor: 'pointer', color: '#64748B', textAlign: 'left', transition: 'all 0.2s' },
  navItemActive: { display: 'flex', alignItems: 'center', gap: '12px', width: '100%', border: 'none', background: '#EFF6FF', padding: '14px', borderRadius: '14px', color: '#2563EB', fontWeight: '700', textAlign: 'left' },
  navBadge: { marginLeft: 'auto', background: '#EF4444', color: '#FFF', padding: '2px 8px', borderRadius: '10px', fontSize: '11px' },
  sidebarFooter: { marginTop: 'auto' },
  statusCard: { background: '#F1F5F9', padding: '15px', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '12px' },
  pulseDot: { width: '8px', height: '8px', background: '#38A169', borderRadius: '50%', animation: 'pulse 2s infinite' },
  statusText: { fontSize: '11px', fontWeight: '700', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis' },
  main: { marginLeft: '280px', flex: 1, padding: '30px 40px' },
  topHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' },
  headerWelcome: { flex: 1 },
  pageTitle: { fontSize: '24px', fontWeight: '900', margin: 0 },
  pageSub: { fontSize: '14px', color: '#64748B' },
  statsRow: { display: 'flex', gap: '15px' },
  miniStatCard: { background: '#FFF', padding: '15px 20px', borderRadius: '18px', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '15px', minWidth: '200px' },
  statIconBox: { width: '40px', height: '40px', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  statLabel: { fontSize: '11px', fontWeight: '700', color: '#94A3B8' },
  statValue: { fontSize: '18px', fontWeight: '900' },
  contentWrapper: { background: '#FFF', borderRadius: '24px', padding: '25px', border: '1px solid #E2E8F0', minHeight: '70vh' },
  toolbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' },
  tabGroup: { display: 'flex', background: '#F1F5F9', padding: '5px', borderRadius: '15px' },
  tab: { border: 'none', background: 'transparent', padding: '8px 16px', borderRadius: '10px', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B' },
  tabActive: { border: 'none', background: '#FFF', padding: '8px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: '800', color: '#2563EB', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
  monitorBadge: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700', color: '#10B981', background: '#ECFDF5', padding: '6px 12px', borderRadius: '10px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' },
  emptyState: { textAlign: 'center', padding: '80px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  emptyIcon: { color: '#CBD5E1', marginBottom: '15px' },
  emptyTitle: { fontSize: '16px', fontWeight: '700', color: '#94A3B8' },
  fadeIn: { animation: 'fadeIn 0.3s ease-out' },
  loadingScreen: { height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '15px', color: '#64748B', fontFamily: "'Kanit', sans-serif" }
};

export default Admin;