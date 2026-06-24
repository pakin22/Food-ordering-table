import React, { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { 
  collection, onSnapshot, doc, updateDoc, 
  addDoc, deleteDoc, serverTimestamp, query, where, getDocs 
} from 'firebase/firestore';
import { 
  Tablet, Plus, Trash2, Power, Users, Clock, Calendar,
  ReceiptText, AlertCircle, X, Printer, Utensils, Store, CheckCircle2, TrendingUp
} from 'lucide-react';

function TableManager({ styles }) {
  // --- States ---
  const [tables, setTables] = useState([]);
  const [newTableId, setNewTableId] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [now, setNow] = useState(new Date());
  const [showBill, setShowBill] = useState(false);
  const [billData, setBillData] = useState(null);

  // --- Effects ---
  // อัปเดตเวลาปัจจุบันทุก 1 นาที เพื่อคำนวณเวลาที่ลูกค้านั่ง (Idle Time)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // ดึงข้อมูลโต๊ะแบบ Real-time จาก Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "tables"), (snap) => {
      const tableData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setTables(tableData.sort((a, b) => 
        String(a.tableNumber).localeCompare(String(b.tableNumber), undefined, {numeric: true})
      ));
    });
    return () => unsub();
  }, []);

  // --- Helper Functions ---
  const getIdleTime = (openedAt) => {
    if (!openedAt) return 0;
    return Math.floor((now - openedAt.toDate()) / (1000 * 60));
  };

  // --- Business Logic Functions ---

  // 1. เพิ่มโต๊ะใหม่เข้าผัง
  const handleAddTable = async () => {
    if (!newTableId.trim()) return;
    try {
      await addDoc(collection(db, "tables"), {
        tableNumber: newTableId,
        isActive: false,
        customerCount: 0,
        status: 'available',
        openedAt: null
      });
      setNewTableId('');
      setIsAdding(false);
    } catch (e) {
      console.error(e);
    }
  };

  // 2. ลบผังโต๊ะ
  const handleDeleteTable = async (id) => {
    if (window.confirm("ต้องการลบโต๊ะนี้ออกจากผังใช่หรือไม่?")) {
      await deleteDoc(doc(db, "tables", id));
    }
  };

  // 3. เปิดโต๊ะ (Check-in)
  const handleOpenTable = async (tableId) => {
    const count = prompt("จำนวนลูกค้าที่เข้าใช้บริการ:", "1");
    if (!count || isNaN(count)) return;

    const tableRef = doc(db, "tables", tableId);
    await updateDoc(tableRef, {
      isActive: true,
      openedAt: serverTimestamp(),
      customerCount: parseInt(count),
      status: 'occupied'
    });
  };

  // 4. ดูรายการอาหาร/สรุปบิล (Quick Bill Preview)
  const handleQuickBill = async (table) => {
    try {
      const q = query(
        collection(db, "orders"), 
        where("tableNumber", "==", table.tableNumber),
        where("status", "in", ["pending", "completed"])
      );
      
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        alert(`โต๊ะ ${table.tableNumber} ยังไม่มีรายการอาหาร`);
        return;
      }

      let items = [];
      let total = 0;
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.items) items = [...items, ...data.items];
        total += data.totalPrice || 0;
      });

      setBillData({
        tableNumber: table.tableNumber,
        items: items,
        total: total,
        openedAt: table.openedAt?.toDate(),
        tableId: table.id
      });
      setShowBill(true);
    } catch (e) { 
      console.error("Error fetching bill:", e);
      alert("ไม่สามารถดึงข้อมูลบิลได้");
    }
  };

  // 5. ปิดโต๊ะและบันทึกประวัติ (Check-out & Archive)
  // 5. ปิดโต๊ะและบันทึกประวัติ (Check-out & Archive)
  const handleCloseTable = async (table) => {
    if (!window.confirm(`ยืนยันการปิดโต๊ะ ${table.tableNumber}? ระบบจะบันทึกประวัติและเคลียร์รายการอาหารเดิมออกทันที`)) return;

    try {
      // 1. ดึงข้อมูล Order ทั้งหมดของโต๊ะนี้ที่ยังค้างอยู่
      const q = query(
        collection(db, "orders"), 
        where("tableNumber", "==", table.tableNumber),
        where("status", "in", ["pending", "completed"])
      );
      const querySnapshot = await getDocs(q);
      
      let totalAmount = 0;
      let orderList = [];
      
      // เตรียมตัวแปรสำหรับอัปเดตหลายไฟล์พร้อมกัน (Batch Update)
      // หมายเหตุ: หากใช้ Firebase version ใหม่แนะนำ writeBatch
      const { writeBatch } = await import('firebase/firestore'); 
      const batch = writeBatch(db);

      querySnapshot.forEach(docSnap => {
        const data = docSnap.data();
        totalAmount += data.totalPrice || 0;
        orderList.push(docSnap.id);

        // --- จุดสำคัญ: เปลี่ยนสถานะออเดอร์เป็น 'archived' เพื่อให้ "หายไป" จากระบบบิลปกติ ---
        const orderRef = doc(db, "orders", docSnap.id);
        batch.update(orderRef, { status: 'archived' }); 
      });

      // 2. บันทึกลง Log (tableSessions)
      await addDoc(collection(db, "tableSessions"), {
        tableId: table.id,
        tableNumber: table.tableNumber,
        checkIn: table.openedAt,
        checkOut: serverTimestamp(),
        durationMinutes: getIdleTime(table.openedAt),
        customerCount: table.customerCount,
        totalAmount: totalAmount,
        orders: orderList,
        timestamp: serverTimestamp()
      });

      // 3. Reset สถานะโต๊ะให้เป็นว่าง
      const tableRef = doc(db, "tables", table.id);
      batch.update(tableRef, {
        isActive: false,
        openedAt: null,
        customerCount: 0,
        status: 'available'
      });

      // ยืนยันการเปลี่ยนแปลงทั้งหมด (ทั้งอัปเดตออเดอร์และรีเซ็ตโต๊ะ)
      await batch.commit();

      setShowBill(false);
      alert("ปิดโต๊ะและเคลียร์รายการอาหารเรียบร้อยแล้ว");
    } catch (e) {
      console.error("Error closing table:", e);
      alert("เกิดข้อผิดพลาดในการปิดโต๊ะ");
    }
  };

  return (
    <div style={{ ...styles?.fadeIn, padding: '24px', backgroundColor: '#F8FAFC', minHeight: '100vh' }}>
      
      {/* --- Dashboard Header --- */}
      <div style={localStyles.topBar}>
        <div style={localStyles.headerInfo}>
          <div style={localStyles.iconCircle}><TrendingUp size={24} /></div>
          <div>
            <h1 style={localStyles.titleText}>TABLE DASHBOARD</h1>
            <p style={localStyles.dateSubText}>
              {now.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {now.toLocaleTimeString('th-TH')}
            </p>
          </div>
        </div>
        
        <div style={localStyles.statsContainer}>
          <div style={localStyles.statItem}>
            <span style={localStyles.statLabel}>ว่าง</span>
            <span style={localStyles.statValue}>{tables.filter(t => !t.isActive).length}</span>
          </div>
          <div style={localStyles.statItem}>
            <span style={localStyles.statLabel}>ใช้งาน</span>
            <span style={{ ...localStyles.statValue, color: '#2563EB' }}>{tables.filter(t => t.isActive).length}</span>
          </div>
          <button onClick={() => setIsAdding(!isAdding)} style={localStyles.mainAddBtn}>
            {isAdding ? <X size={18} /> : <Plus size={18} />} {isAdding ? 'ยกเลิก' : 'เพิ่มโต๊ะ'}
          </button>
        </div>
      </div>

      {/* --- Add Table Bar --- */}
      {isAdding && (
        <div style={localStyles.addFormCard}>
          <div style={{ display: 'flex', gap: '12px', width: '100%', maxWidth: '500px' }}>
            <input 
              style={localStyles.formInput} 
              placeholder="ระบุเลขโต๊ะ (เช่น A1, 01, VIP)" 
              value={newTableId} 
              onChange={(e) => setNewTableId(e.target.value)}
            />
            <button style={localStyles.confirmBtn} onClick={handleAddTable}>สร้างผังโต๊ะ</button>
          </div>
        </div>
      )}

      {/* --- Tables Grid --- */}
      <div style={localStyles.grid}>
        {tables.map(table => {
          const isActive = table.isActive;
          const idle = getIdleTime(table.openedAt);

          return (
            <div key={table.id} style={{
              ...localStyles.tableCard,
              background: isActive ? '#FFFFFF' : '#F1F5F9',
              border: isActive ? '1px solid #BFDBFE' : '1px solid transparent',
              boxShadow: isActive ? '0 15px 30px -10px rgba(37, 99, 235, 0.15)' : 'none'
            }}>
              <div style={localStyles.cardHeader}>
                <div style={localStyles.tableBadge}>
                  <Tablet size={16} color={isActive ? '#2563EB' : '#64748B'} />
                  <span style={{ fontWeight: '800' }}>โต๊ะ {table.tableNumber}</span>
                </div>
                {isActive ? (
                  <div style={localStyles.livePulse} />
                ) : (
                  <button style={localStyles.deleteIcon} onClick={() => handleDeleteTable(table.id)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div style={localStyles.cardContent}>
                <div style={localStyles.infoRow}>
                  <Users size={18} color={isActive ? '#334155' : '#94A3B8'} />
                  <span style={{ fontSize: '15px', color: isActive ? '#0F172A' : '#94A3B8', fontWeight: '700' }}>
                    {isActive ? `${table.customerCount} คน` : 'พร้อมให้บริการ'}
                  </span>
                </div>
                
                {isActive && (
                  <>
                    <div style={localStyles.infoRow}>
                      <Clock size={16} color="#64748B" />
                      <span style={{ fontSize: '13px', color: '#64748B' }}>นั่งมาแล้ว: <b>{idle} นาที</b></span>
                    </div>
                    <div style={localStyles.infoRow}>
                      <Calendar size={16} color="#64748B" />
                      <span style={{ fontSize: '13px', color: '#64748B' }}>
                        เข้าเมื่อ: {table.openedAt?.toDate().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div style={localStyles.cardFooter}>
                {isActive ? (
                  <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                    <button style={localStyles.btnBill} onClick={() => handleCloseTable(table)}>
                      <Power size={14} /> ปิดโต๊ะ
                    </button>
                    <button style={localStyles.btnView} onClick={() => handleQuickBill(table)}>
                      <ReceiptText size={14} /> ดูบิล
                    </button>
                  </div>
                ) : (
                  <button style={localStyles.btnOpen} onClick={() => handleOpenTable(table.id)}>
                    <CheckCircle2 size={16} /> เริ่มใช้บริการ
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* --- Bill Summary Modal --- */}
      {showBill && billData && (
        <div style={localStyles.overlay}>
          <div style={localStyles.billContainer}>
            <div style={localStyles.billHeader}>
              <div style={localStyles.billBadge}>RECEIPT PREVIEW</div>
              <button onClick={() => setShowBill(false)} style={localStyles.closeBtn}><X size={20}/></button>
            </div>

            <div style={localStyles.receiptScroll}>
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <Utensils size={32} color="#2563EB" />
                <h2 style={{ margin: '8px 0' }}>ครัวหอมแกงพารวย</h2>
                <div style={localStyles.divider} />
              </div>

              <div style={localStyles.billMeta}>
                <span>โต๊ะ: <strong>{billData.tableNumber}</strong></span>
                <span>{new Date().toLocaleTimeString('th-TH')}</span>
              </div>

              <div style={localStyles.itemList}>
                {billData.items.map((item, i) => (
                  <div key={i} style={localStyles.itemRow}>
                    <div style={{ flex: 1 }}>
                      <div style={localStyles.itemName}>{item.name}</div>
                      <div style={localStyles.itemSub}>{item.selectedMeat?.name || 'ปกติ'} | {item.spicyLevel || 'ไม่ระบุ'}</div>
                    </div>
                    <div style={localStyles.itemQty}>x{item.quantity}</div>
                    <div style={localStyles.itemPrice}>{(item.pricePerUnit * item.quantity).toLocaleString()}</div>
                  </div>
                ))}
              </div>

              <div style={localStyles.divider} />

              <div style={localStyles.totalSection}>
                <span style={{ color: '#64748B' }}>ยอดรวมสุทธิ</span>
                <span style={{ fontSize: '28px', fontWeight: '900', color: '#0F172A' }}>฿{billData.total.toLocaleString()}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={() => window.print()} style={localStyles.btnPrint}>
                <Printer size={18} /> พิมพ์ใบเสร็จ
              </button>
              <button onClick={() => handleCloseTable(tables.find(t => t.id === billData.tableId))} style={localStyles.btnFinalClose}>
                ยืนยันการรับเงิน/ปิดโต๊ะ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Styles ---
const localStyles = {
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', background: '#FFF', padding: '24px 32px', borderRadius: '24px', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' },
  headerInfo: { display: 'flex', alignItems: 'center', gap: '16px' },
  iconCircle: { width: '52px', height: '52px', borderRadius: '16px', background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF' },
  titleText: { margin: 0, fontSize: '22px', fontWeight: '900', color: '#1E293B' },
  dateSubText: { margin: 0, fontSize: '13px', color: '#64748B' },
  
  statsContainer: { display: 'flex', alignItems: 'center', gap: '28px' },
  statItem: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end' },
  statLabel: { fontSize: '11px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase' },
  statValue: { fontSize: '22px', fontWeight: '900' },
  mainAddBtn: { background: '#0F172A', color: '#FFF', border: 'none', padding: '12px 20px', borderRadius: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' },

  addFormCard: { background: '#FFF', padding: '20px', borderRadius: '20px', marginBottom: '24px', display: 'flex', justifyContent: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', border: '1px solid #E2E8F0' },
  formInput: { flex: 1, padding: '12px 16px', borderRadius: '12px', border: '1px solid #CBD5E1', outline: 'none', fontSize: '14px' },
  confirmBtn: { background: '#2563EB', color: '#FFF', border: 'none', padding: '0 24px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' },

  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '24px' },
  tableCard: { borderRadius: '28px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', transition: '0.3s' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  tableBadge: { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', background: 'rgba(255,255,255,0.6)', borderRadius: '14px' },
  livePulse: { width: '10px', height: '10px', background: '#22C55E', borderRadius: '50%', boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.2)' },
  deleteIcon: { background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer' },
  
  cardContent: { display: 'flex', flexDirection: 'column', gap: '12px' },
  infoRow: { display: 'flex', alignItems: 'center', gap: '12px' },

  cardFooter: { marginTop: 'auto' },
  btnOpen: { width: '100%', padding: '14px', borderRadius: '16px', border: 'none', background: '#2563EB', color: '#FFF', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  btnBill: { flex: 1.2, padding: '12px', borderRadius: '16px', border: 'none', background: '#FEE2E2', color: '#EF4444', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' },
  btnView: { flex: 1, padding: '12px', borderRadius: '16px', border: '1px solid #E2E8F0', background: '#FFF', color: '#475569', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' },
  
  // Modal
  overlay: { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' },
  billContainer: { background: '#FFF', width: '100%', maxWidth: '420px', borderRadius: '32px', padding: '32px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' },
  billHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  billBadge: { background: '#F1F5F9', padding: '6px 14px', borderRadius: '10px', fontSize: '11px', fontWeight: '900', color: '#64748B' },
  closeBtn: { border: 'none', background: '#F1F5F9', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  receiptScroll: { overflowY: 'auto', paddingRight: '10px' },
  billMeta: { display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '15px' },
  divider: { borderTop: '1px dashed #E2E8F0', margin: '15px 0' },
  itemList: { display: 'flex', flexDirection: 'column', gap: '14px' },
  itemRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemName: { fontWeight: '700', fontSize: '15px' },
  itemSub: { fontSize: '11px', color: '#94A3B8' },
  itemQty: { fontSize: '14px', fontWeight: '700', color: '#64748B', width: '40px', textAlign: 'center' },
  itemPrice: { fontSize: '15px', fontWeight: '800', width: '60px', textAlign: 'right' },
  totalSection: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', margin: '10px 0' },
  btnPrint: { flex: 1, padding: '14px', borderRadius: '16px', background: '#F1F5F9', border: 'none', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  btnFinalClose: { flex: 2, padding: '14px', borderRadius: '16px', background: '#0F172A', color: '#FFF', border: 'none', fontWeight: '700', cursor: 'pointer' }
};

export default TableManager;