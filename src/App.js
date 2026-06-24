import React, { useEffect, useState } from 'react';
import Admin from './Admin';
import MenuCard from './components/MenuCard';
import OptionModal from './components/OptionModal';
import CartModal from './components/CartModal';
import { db } from './firebaseConfig';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  where,
  doc
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';

import { Utensils, History, Clock, CheckCircle2, Lock } from 'lucide-react';

const logoImg = process.env.PUBLIC_URL + '/logo.png';

function App() {
  // --- States เดิม ---
  const [tableId, setTableId] = useState(null); // เก็บ Document ID (รหัสสุ่ม)
  const [tableInfo, setTableInfo] = useState({ number: '', name: '' }); // เก็บข้อมูลเลขโต๊ะจริง
  const [isTableActive, setIsTableActive] = useState(true);
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState(['ทั้งหมด']); 
  const [loading, setLoading] = useState(true);
  const [activeItem, setActiveItem] = useState(null);
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState('ทั้งหมด');
  const [myOrders, setMyOrders] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showCart, setShowCart] = useState(false);

  useEffect(() => {
    const auth = getAuth();
    const params = new URLSearchParams(window.location.search);
    // รองรับทั้ง ?table= และ ?tid= เพื่อความยืดหยุ่น
    const idFromUrl = params.get('table') || params.get('tid');
    const savedTableId = sessionStorage.getItem('assignedTableId');

    // 1. จัดการเรื่อง Auth และการระบุตัวตนโต๊ะ
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (idFromUrl || savedTableId) {
        const targetId = idFromUrl || savedTableId;
        
        if (!savedTableId) sessionStorage.setItem('assignedTableId', targetId);
        setTableId(targetId);

        if (!user) {
          signInAnonymously(auth).catch((err) => console.error("Anon Login Error:", err));
        }
      } else {
        setTableId(null);
      }
    });

    // 2. ดึงข้อมูล Categories & Menus (Logic เดิม)
    const unsubCats = onSnapshot(query(collection(db, "categories"), orderBy("name")), (snap) => {
      const catList = snap.docs.map(doc => doc.data().name);
      setCategories(['ทั้งหมด', ...catList]);
    });

    const unsubMenus = onSnapshot(collection(db, "menus"), (snap) => {
      setMenus(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => { 
      unsubscribeAuth();
      unsubCats(); 
      unsubMenus(); 
    };
  }, []);

  // 3. ติดตามสถานะโต๊ะและออเดอร์ (ปรับปรุงให้ใช้ Auto-ID)
// 3. ติดตามสถานะโต๊ะและออเดอร์
useEffect(() => {
  if (!tableId) return;

  // --- 1. ติดตามสถานะโต๊ะ (Table Status) ---
  const unsubTableStatus = onSnapshot(doc(db, "tables", tableId), (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      
      // ถ้าโต๊ะถูกปิด (isActive === false)
      if (data.isActive === false) {
        setMyOrders([]); // ล้างประวัติ
        setCart([]);     // ล้างตะกร้า
        setShowHistory(false); // กลับหน้าเมนู
        setShowCart(false);    // ปิด Modal ตะกร้า
        // หมายเหตุ: ไม่แนะนำให้ล้าง assignedTableId ทันทีเพื่อให้ระบบยังคงจำ ID โต๊ะได้ 
        // แต่จะถูกบล็อกด้วยหน้า "โต๊ะยังไม่เปิดใช้งาน" แทน
      }

      setIsTableActive(data.isActive);
      setTableInfo({
        number: data.tableNumber,
        name: data.name
      });
    } else {
      setIsTableActive(false); 
    }
  });

  // --- 2. ติดตามออเดอร์ (Orders) ---
  const qMyOrders = query(
    collection(db, "orders"),
    where("tableId", "==", tableId),
    where("status", "in", ["pending", "completed"]), // *** เพิ่ม Filter ตรงนี้ ***
    orderBy("createdAt", "desc")
  );
  
  const unsubMyOrders = onSnapshot(qMyOrders, (snap) => {
    // ดึงข้อมูลออเดอร์มาแสดงเฉพาะรายการที่ "ยังไม่ถูก Archive"
    const orderData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setMyOrders(orderData);
  });

  return () => { 
    unsubTableStatus(); 
    unsubMyOrders(); 
  };
}, [tableId]); // ใช้ tableId เป็นตัวเฝ้าดูหลัก

  // --- ฟังก์ชันการคำนวณและจัดการ Cart (Logic เดิมทั้งหมด) ---
  const calculateItemPrice = (item) => {
    const basePrice = Number(item.price) || 0;
    const specialAddon = item.isSpecial ? (Number(item.priceSpecial) || 0) : 0;
    const meatExtra = item.selectedMeat ? (Number(item.selectedMeat.extra) || 0) : 0;
    return basePrice + specialAddon + meatExtra;
  };

  const handleUpdateQuantity = (cartId, amount) => {
    setCart(prev => prev.map(item => 
      item.cartId === cartId ? { ...item, quantity: Math.max(1, item.quantity + amount) } : item
    ));
  };

  const handleEditItem = (item) => {
    setCart(prev => prev.filter(i => i.cartId !== item.cartId));
    setActiveItem({ ...item, isEditing: true });
    setShowCart(false);
  };

  const handleAddToCart = (item, meat, spicy, qty, note, isSpecial) => {
    const cartId = `${item.id}-${meat?.name || 'none'}-${spicy}-${isSpecial ? 'special' : 'normal'}-${note || 'none'}`;
    setCart(prev => {
      const exists = prev.find(i => i.cartId === cartId);
      if (exists) {
        return prev.map(i => i.cartId === cartId ? { ...i, quantity: i.quantity + qty } : i);
      }
      return [...prev, { ...item, cartId, quantity: qty, selectedMeat: meat, spicyLevel: spicy, note, isSpecial }];
    });
    setActiveItem(null);
  };

  const handleRemoveFromCart = (cartId) => {
    setCart(prev => prev.filter(item => item.cartId !== cartId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || !isTableActive) return;
    try {
      const orderData = {
        tableId: tableId,             // รหัสสุ่มสำหรับระบุโต๊ะในระบบ
        tableNumber: tableInfo.number, // เลขโต๊ะสำหรับแสดงผลในหน้า Admin
        items: cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          pricePerUnit: calculateItemPrice(item),
          isSpecial: item.isSpecial || false,
          selectedMeat: item.selectedMeat || null,
          spicyLevel: item.spicyLevel || null,
          note: item.note || ""
        })),
        totalPrice: cart.reduce((t, i) => t + (calculateItemPrice(i) * i.quantity), 0),
        status: 'pending',
        createdAt: serverTimestamp(),
        customerUid: getAuth().currentUser.uid // บันทึก UID เพื่อใช้ใน Security Rules
      };
      await addDoc(collection(db, "orders"), orderData);
      setCart([]); 
      setShowCart(false); 
      setShowHistory(true); 
    } catch (error) {
      console.error("Checkout Error:", error);
      alert("เกิดข้อผิดพลาดในการสั่งอาหาร");
    }
  };

  // --- Render Logic ---
  if (loading) return (
    <div style={styles.splashContainer}>
      <img src={logoImg} style={styles.splashLogo} alt="Logo" />
      <div style={styles.loaderLine}><div style={styles.loaderProgress}></div></div>
    </div>
  );

  if (!tableId) return <Admin />;

  if (!isTableActive) return (
    <div style={styles.inactiveContainer}>
      <Lock size={64} color="#d4af37" />
      <h2 style={{marginTop: '20px', color: '#fff'}}>โต๊ะยังไม่เปิดใช้งาน</h2>
      <p style={{color: '#999'}}>กรุณาติดต่อพนักงานเพื่อเปิดโต๊ะครับ</p>
    </div>
  );

  const filteredMenus = activeCategory === 'ทั้งหมด' ? menus : menus.filter(m => m.category === activeCategory);

  return (
    <div style={styles.container}>
      <div style={styles.heroSection}>
        <div style={styles.heroOverlay}></div>
        <div style={styles.heroContent}>
          <div style={styles.logoCircle}><img src={logoImg} style={styles.mainLogo} alt="Logo" /></div>
          <h2 style={styles.brandName}>ครัวหอมแกงพารวย</h2>
          <div style={styles.tableBadge}>
             <span style={{fontSize: '11px', textTransform: 'uppercase'}}>Table</span>
             <span style={{fontSize: '18px', fontWeight: 'bold', marginLeft: '6px'}}>{tableInfo.number || '...'}</span>
          </div>
        </div>
      </div>

      {!showHistory && (
        <div style={styles.categorySticky}>
          <div style={styles.categoryWrapper}>
            {categories.map(cat => (
              <button 
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={activeCategory === cat ? styles.categoryBtnActive : styles.categoryBtn}
              >{cat}</button>
            ))}
          </div>
        </div>
      )}

      <div style={styles.mainContent}>
        {showHistory ? (
          <div style={styles.historySection}>
            <h3 style={styles.sectionTitle}>ประวัติการสั่งซื้อ</h3>
            {myOrders.length === 0 ? (
              <div style={styles.emptyState}>ยังไม่มีรายการที่สั่ง</div>
            ) : (
              myOrders.map((order) => (
                <div key={order.id} style={styles.historyCard}>
                  <div style={styles.historyHeader}>
                    <div style={styles.orderTimeGroup}>
                      <Clock size={14} color="#999" />
                      <span style={styles.orderTime}>
                        {order.createdAt?.toDate ? order.createdAt.toDate().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '...'} น.
                      </span>
                    </div>
                    <div style={{
                      ...styles.statusBadge,
                      backgroundColor: order.status === 'pending' ? '#fff8e1' : '#e8f5e9',
                      color: order.status === 'pending' ? '#ffa000' : '#2e7d32'
                    }}>
                      {order.status === 'pending' ? <Clock size={12} /> : <CheckCircle2 size={12} />}
                      <span>{order.status === 'pending' ? 'กำลังเตรียม' : 'เสิร์ฟแล้ว'}</span>
                    </div>
                  </div>
                  {order.items.map((item, i) => (
                    <div key={i} style={styles.historyItem}>
                      <span>{item.name} {item.isSpecial ? '(พิเศษ)' : ''} x {item.quantity}</span>
                      <span style={{fontWeight: '500'}}>฿{(item.pricePerUnit * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  <div style={styles.historyTotal}>฿{order.totalPrice.toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        ) : (
          <>
            <div style={styles.sectionHeader}>
              <h3 style={styles.sectionTitle}>{activeCategory}</h3>
              <span style={styles.menuCount}>{filteredMenus.length} รายการ</span>
            </div>
            <div style={styles.menuGrid}>
              {filteredMenus.map(item => (
                <MenuCard 
                  key={item.id} 
                  item={item} 
                  onSelect={setActiveItem} 
                  tableNumber={tableInfo.number} 
                />
              ))}
            </div>
          </>
        )}
      </div>

      {activeItem && (
        <OptionModal item={activeItem} onClose={() => setActiveItem(null)} onConfirm={handleAddToCart} />
      )}

      {cart.length > 0 && !showHistory && (
        <div style={styles.cartFloating}>
          <button style={styles.cartInner} onClick={() => setShowCart(true)}>
            <div style={styles.cartInfo}>
              <div style={styles.cartQtyBadge}>{cart.reduce((a, b) => a + b.quantity, 0)}</div>
              <span style={{fontWeight: '600'}}>ดูตะกร้าสินค้า</span>
            </div>
            <span style={{fontWeight: 'bold', fontSize: '18px'}}>
                ฿{cart.reduce((t, i) => t + (calculateItemPrice(i) * i.quantity), 0).toLocaleString()}
            </span>
          </button>
        </div>
      )}

      <CartModal 
        isOpen={showCart} onClose={() => setShowCart(false)} cart={cart}
        onRemove={handleRemoveFromCart} onUpdateQuantity={handleUpdateQuantity}
        onEdit={handleEditItem} onCheckout={handleCheckout}
      />

      <div style={styles.bottomNav}>
        <button onClick={() => { setShowHistory(false); setShowCart(false); }} style={!showHistory ? styles.navItemActive : styles.navItem}>
          <Utensils size={24} />
          <span style={styles.navLabel}>เมนูอาหาร</span>
        </button>
        <button onClick={() => setShowHistory(true)} style={showHistory ? styles.navItemActive : styles.navItem}>
          <div style={styles.navIconContainer}>
            <History size={24} />
            {myOrders.length > 0 && <span style={styles.navBadge}></span>}
          </div>
          <span style={styles.navLabel}>ประวัติสั่งซื้อ</span>
        </button>
      </div>
    </div>
  );
}

// ... (styles คงเดิมตามที่คุณส่งมา) ...
const styles = {
  container: { background: '#f8f9fa', minHeight: '100vh', fontFamily: "'Kanit', sans-serif" },
  splashContainer: { height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#0a2321' },
  inactiveContainer: { height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#1a1a1a', textAlign: 'center', padding: '20px' },
  splashLogo: { width: '180px', marginBottom: '20px' },
  loaderLine: { width: '120px', height: '3px', background: 'rgba(212,175,55,0.2)', borderRadius: '10px', overflow: 'hidden' },
  loaderProgress: { width: '40%', height: '100%', background: '#d4af37' },
  heroSection: { height: '260px', background: 'url("https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=2070") center/cover', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '0 0 30px 30px' },
  heroOverlay: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(10,35,33,0.9) 100%)', borderRadius: '0 0 30px 30px' },
  heroContent: { position: 'relative', textAlign: 'center', zIndex: 1 },
  logoCircle: { width: '80px', height: '80px', background: '#fff', borderRadius: '20px', margin: '0 auto 15px', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  mainLogo: { width: '60px' },
  brandName: { color: '#fff', fontSize: '20px', marginBottom: '10px' },
  tableBadge: { background: '#d4af37', padding: '5px 15px', borderRadius: '10px', color: '#0a2321', display: 'inline-flex', alignItems: 'center' },
  categorySticky: { position: 'sticky', top: 0, zIndex: 100, background: 'rgba(248,249,250,0.9)', backdropFilter: 'blur(10px)', padding: '15px 0' },
  categoryWrapper: { display: 'flex', overflowX: 'auto', padding: '0 20px', gap: '10px' },
  categoryBtn: { padding: '8px 18px', borderRadius: '12px', border: 'none', background: '#fff', color: '#666', whiteSpace: 'nowrap' },
  categoryBtnActive: { padding: '8px 18px', borderRadius: '12px', background: '#0a2321', color: '#d4af37', border: 'none' },
  mainContent: { padding: '0 20px 140px' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0' },
  sectionTitle: { fontSize: '18px', fontWeight: 'bold', color: '#0a2321' },
  menuCount: { fontSize: '12px', color: '#999' },
  menuGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
  historyCard: { background: '#fff', borderRadius: '15px', padding: '15px', marginBottom: '15px' },
  historyHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px' },
  orderTimeGroup: { display: 'flex', alignItems: 'center', gap: '5px' },
  orderTime: { fontSize: '12px', color: '#999' },
  statusBadge: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', padding: '4px 10px', borderRadius: '8px' },
  historyItem: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' },
  historyTotal: { textAlign: 'right', fontWeight: 'bold', borderTop: '1px solid #eee', marginTop: '10px', paddingTop: '10px', color: '#0a2321' },
  emptyState: { textAlign: 'center', marginTop: '50px', color: '#999' },
  cartFloating: { position: 'fixed', bottom: '90px', left: '20px', right: '20px', zIndex: 900 },
  cartInner: { width: '100%', background: '#0a2321', padding: '15px 20px', borderRadius: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', color: '#d4af37' },
  cartInfo: { display: 'flex', alignItems: 'center', gap: '10px' },
  cartQtyBadge: { background: '#d4af37', color: '#0a2321', width: '22px', height: '22px', borderRadius: '6px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '12px' },
  bottomNav: { position: 'fixed', bottom: 0, left: 0, right: 0, height: '70px', background: '#fff', display: 'flex', justifyContent: 'space-around', alignItems: 'center', boxShadow: '0 -5px 15px rgba(0,0,0,0.05)' },
  navItem: { background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#ccc' },
  navItemActive: { background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#0a2321' },
  navIconContainer: { position: 'relative' },
  navLabel: { fontSize: '10px', marginTop: '4px' },
  navBadge: { position: 'absolute', top: 0, right: 0, background: '#d4af37', width: '8px', height: '8px', borderRadius: '50%', border: '2px solid #fff' }
};

export default App;