import React, { useEffect, useRef, useState } from 'react';
import { 
  Trash2, Clock, CheckCircle2, 
  RotateCcw, Utensils, Flame, StickyNote, Star, BellRing, Sparkles
} from 'lucide-react';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { isBefore, subHours } from 'date-fns';

/**
 * @param {Object} order - ข้อมูลออเดอร์
 * @param {string} viewMode - 'active' สำหรับหน้าครัว, 'history' สำหรับหน้าดูย้อนหลัง
 */
const OrderCard = ({ order, viewMode = 'active' }) => {
  const [isNew, setIsNew] = useState(true);
  const orderTime = order.createdAt?.toDate ? order.createdAt.toDate() : new Date();
  
  // คำนวณเวลาที่ผ่านไป
  const diffMin = Math.floor((new Date() - orderTime) / (1000 * 60));
  const isPending = order.status === 'pending';
  
  // สถานะแจ้งเตือน (เฉพาะออเดอร์ที่ยังไม่เสร็จ)
  const isWarning = diffMin >= 5 && isPending;
  const isOverdue = diffMin >= 15 && isPending;

  // เสียงแจ้งเตือน
  const newOrderSound = useRef(new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'));
  const alertSound = useRef(new Audio('https://assets.mixkit.co/active_storage/sfx/1003/1003-preview.mp3'));

  useEffect(() => {
    // 1. แจ้งเตือนออเดอร์ใหม่ (เฉพาะหน้าครัว)
    if (isNew && viewMode === 'active') {
      newOrderSound.current.play().catch(() => {});
      const timer = setTimeout(() => setIsNew(false), 3000);
      return () => clearTimeout(timer);
    }

    // 2. แจ้งเตือนออเดอร์ที่ค้างนาน (Loop ทุก 30 วินาที)
    let interval;
    if (isWarning && viewMode === 'active') {
      alertSound.current.volume = 0.3;
      interval = setInterval(() => {
        alertSound.current.play().catch(() => {});
      }, 30000);
    }
    return () => clearInterval(interval);
  }, [isWarning, isNew, viewMode]);

  // Logic การซ่อนออเดอร์เก่า (ในโหมด Active)
  // ถ้าออเดอร์เสร็จแล้ว (completed) และเก่ากว่า 12 ชั่วโมง จะไม่ Render ในหน้า Dashboard หลัก
  const twelveHoursAgo = subHours(new Date(), 12);
  if (viewMode === 'active' && !isPending && isBefore(orderTime, twelveHoursAgo)) {
    return null;
  }

  const toggleStatus = async () => {
    try {
      const newStatus = isPending ? 'completed' : 'pending';
      await updateDoc(doc(db, "orders", order.id), { status: newStatus });
    } catch (error) { console.error("Update error:", error); }
  };

  const removeOrder = async () => {
    if (window.confirm(`ลบออเดอร์โต๊ะ ${order.tableNumber}? (ข้อมูลจะหายไปจากระบบประวัติ)`)) {
      try {
        await deleteDoc(doc(db, "orders", order.id));
      } catch (error) { console.error("Delete error:", error); }
    }
  };

  const theme = {
    primary: isOverdue ? '#EF4444' : (isWarning ? '#F59E0B' : (isPending ? '#3B82F6' : '#10B981')),
    light: isOverdue ? '#FEF2F2' : (isWarning ? '#FFFBEB' : (isPending ? '#EFF6FF' : '#F0FDF4')),
  };

  return (
    <div style={{
      ...localStyles.card,
      borderColor: theme.primary,
      background: isPending ? '#FFFFFF' : '#FAFAFA',
      transform: (isNew && viewMode === 'active') ? 'scale(1.02)' : 'scale(1)',
      opacity: isPending ? 1 : 0.85, // ออเดอร์ที่เสร็จแล้วจะดูจางลงเล็กน้อย
    }}>
      <div style={{ height: '6px', background: theme.primary }} />

      {/* HEADER */}
      <div style={localStyles.header}>
        <div style={localStyles.headerLeft}>
          <div style={{ ...localStyles.tableId, background: theme.primary }}>
            {order.tableNumber}
          </div>
          <div>
            <div style={localStyles.tableLabel}>โต๊ะ</div>
            {isWarning && viewMode === 'active' && (
              <div className="blink" style={{ color: theme.primary, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 'bold' }}>
                <BellRing size={14} /> {diffMin} น.
              </div>
            )}
          </div>
        </div>
        <div style={localStyles.timeBlock}>
          <Clock size={16} color="#64748B" />
          <span style={{ fontWeight: '700', fontSize: '16px', color: '#334155' }}>
            {orderTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* BODY */}
      <div style={localStyles.body}>
        {order.items?.map((item, idx) => (
          <div key={idx} style={{
            ...localStyles.itemBox,
            backgroundColor: item.isSpecial ? '#F0F9FF' : '#FFFFFF',
            borderColor: item.isSpecial ? '#BAE6FD' : '#F1F5F9',
          }}>
            <div style={localStyles.itemGrid}>
              <div style={{ ...localStyles.qtyCircle, backgroundColor: theme.light, color: theme.primary }}>
                {item.quantity}
              </div>
              <div style={{ flex: 1 }}>
                <div style={localStyles.itemName}>
                  {item.name}
                  {item.isSpecial && (
                    <span style={localStyles.specialBadge}>
                      <Sparkles size={12} /> พิเศษ
                    </span>
                  )}
                </div>
                
                <div style={localStyles.tagRow}>
                  {item.selectedMeat && <span style={localStyles.tag}><Utensils size={12} /> {item.selectedMeat.name}</span>}
                  {item.spicyLevel && (
                    <span style={{ 
                      ...localStyles.tag, 
                      background: item.spicyLevel.includes('มาก') ? '#FEE2E2' : '#FEF3C7', 
                      color: item.spicyLevel.includes('มาก') ? '#B91C1C' : '#B45309' 
                    }}>
                      <Flame size={12} /> {item.spicyLevel}
                    </span>
                  )}
                </div>

                {item.note && (
                  <div style={localStyles.noteBox}>
                    <StickyNote size={14} /> <span>{item.note}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* FOOTER */}
      <div style={localStyles.footer}>
        <div style={localStyles.summary}>
          <span style={{ color: '#64748B', fontSize: '14px', fontWeight: '600' }}>รวม {order.items?.length} รายการ</span>
          <span style={localStyles.priceText}>฿{Number(order.totalPrice).toLocaleString()}</span>
        </div>
        <div style={localStyles.btnRow}>
          <button 
            onClick={toggleStatus} 
            style={{ ...localStyles.btnMain, background: theme.primary }}
          >
            {isPending ? <CheckCircle2 size={18} /> : <RotateCcw size={18} />}
            {isPending ? 'เสร็จสิ้น' : 'ดึงกลับ'}
          </button>
          
          {/* ปุ่มลบแสดงเฉพาะในโหมดประวัติ หรือออเดอร์ที่เสร็จแล้วเพื่อความปลอดภัย */}
          {(viewMode === 'history' || !isPending) && (
            <button onClick={removeOrder} style={localStyles.btnDelete}>
              <Trash2 size={18} />
            </button>
          )}
        </div>
      </div>

      <style>{`
        .blink { animation: blinker 1.5s linear infinite; }
        @keyframes blinker { 50% { opacity: 0.3; } }
      `}</style>
    </div>
  );
};

const localStyles = {
  card: {
    borderRadius: '16px', overflow: 'hidden', border: '2px solid',
    display: 'flex', flexDirection: 'column', height: '100%',
    transition: 'all 0.2s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
  },
  header: {
    padding: '12px 16px', display: 'flex', justifyContent: 'space-between', 
    alignItems: 'center', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0'
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
  tableId: {
    width: '42px', height: '42px', borderRadius: '10px', display: 'flex', 
    alignItems: 'center', justifyContent: 'center', color: '#FFF', fontSize: '20px', fontWeight: '800'
  },
  tableLabel: { fontSize: '11px', fontWeight: 'bold', color: '#94A3B8', textTransform: 'uppercase' },
  timeBlock: { display: 'flex', alignItems: 'center', gap: '6px' },

  body: { padding: '12px', flex: 1, overflowY: 'auto' },
  itemBox: {
    borderRadius: '12px', padding: '10px',
    marginBottom: '8px', border: '1px solid',
  },
  itemGrid: { display: 'flex', gap: '12px', alignItems: 'flex-start' },
  qtyCircle: {
    minWidth: '34px', height: '34px', borderRadius: '50%', display: 'flex', 
    alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: '800'
  },
  itemName: { fontSize: '18px', fontWeight: '700', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '8px' },
  specialBadge: {
    background: '#E0F2FE', color: '#0369A1', padding: '1px 8px', 
    borderRadius: '6px', fontSize: '12px', display: 'inline-flex', 
    alignItems: 'center', gap: '3px', fontWeight: 'bold', border: '1px solid #BAE6FD'
  },
  tagRow: { display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' },
  tag: { 
    padding: '2px 8px', borderRadius: '6px', fontSize: '13px', 
    fontWeight: '600', background: '#F1F5F9', color: '#475569',
    display: 'flex', alignItems: 'center', gap: '4px'
  },
  noteBox: {
    marginTop: '8px', padding: '6px 10px', borderRadius: '8px',
    background: '#FFFBE6', border: '1px solid #FEF3C7',
    color: '#92400E', fontSize: '13px', display: 'flex', gap: '6px', alignItems: 'center'
  },

  footer: { padding: '12px 16px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC' },
  summary: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  priceText: { fontSize: '20px', fontWeight: '800', color: '#1E293B' },
  btnRow: { display: 'flex', gap: '8px' },
  btnMain: {
    flex: 1, height: '40px', border: 'none', borderRadius: '10px',
    color: '#FFF', fontWeight: '700', fontSize: '15px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
  },
  btnDelete: {
    width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #E2E8F0',
    background: '#FFF', color: '#94A3B8', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  }
};

export default OrderCard;