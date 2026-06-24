import React from 'react';

// เพิ่ม isTableActive เข้ามาใน props
const OrderHistory = ({ orders, isTableActive }) => {
  
  // เงื่อนไขสำคัญ: ถ้าไม่มีออเดอร์ หรือ โต๊ะถูกปิด (isTableActive เป็น false) ให้ไม่ต้องแสดงอะไรเลย
  if (orders.length === 0 || !isTableActive) return null;

  return (
    <div style={styles.historyContainer}>
      <h3 style={styles.historyTitle}>📋 ประวัติการสั่งซื้อของคุณ</h3>
      {orders.map((order, index) => (
        <div key={order.id} style={styles.historyCard}>
          <div style={styles.historyHeader}>
            <span>คำสั่งซื้อที่ {orders.length - index}</span>
            <span style={{
                ...styles.statusBadge,
                // ปรับสีตามสถานะเพื่อให้ดูง่ายขึ้น
                color: order.status === 'pending' ? '#D4AF37' : '#2e7d32',
                background: order.status === 'pending' ? 'rgba(212,175,55,0.1)' : 'rgba(46,125,50,0.1)'
            }}>
              {order.status === 'pending' ? '⏳ กำลังเตรียม' : '✅ เสิร์ฟแล้ว'}
            </span>
          </div>
          <div style={styles.historyItems}>
            {order.items.map((item, idx) => (
              <div key={idx} style={styles.historyItemRow}>
                <span>{item.name} x {item.quantity}</span>
                <span>฿{(item.pricePerUnit * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div style={styles.historyTotal}>
            รวมสุทธิ: ฿{order.totalPrice.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
};

// ... styles เหมือนเดิม ...
const styles = {
  historyContainer: { padding: '20px', background: '#fff', borderRadius: '20px', margin: '20px 0' },
  historyTitle: { fontSize: '18px', color: '#0a2321', marginBottom: '15px' },
  historyCard: { border: '1px solid #eee', borderRadius: '15px', padding: '15px', marginBottom: '10px' },
  historyHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontWeight: 'bold' },
  statusBadge: { fontSize: '12px', padding: '2px 8px', borderRadius: '10px' },
  historyItemRow: { display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#666', marginBottom: '5px' },
  historyTotal: { textAlign: 'right', fontWeight: 'bold', borderTop: '1px dashed #eee', paddingTop: '10px', marginTop: '10px', color: '#0a2321' }
};

export default OrderHistory;