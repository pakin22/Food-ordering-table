import React from 'react';
import { X, Trash2, ShoppingCart, Plus, Minus, Edit3 } from 'lucide-react';

const CartModal = ({ isOpen, cart, onClose, onRemove, onUpdateQuantity, onEdit, onCheckout }) => {
  if (!isOpen) return null;

  const totalPrice = cart.reduce((t, i) => {
    const p = Number(i.price) || 0;
    const s = i.isSpecial ? Number(i.priceSpecial || 0) : 0;
    const e = Number(i.selectedMeat?.extra) || 0;
    const qty = Number(i.quantity) || 0;
    return t + ((p + s + e) * qty);
  }, 0);

  return (
    <div style={styles.overlay}>
      <div style={styles.bottomSheet}>
        <div style={styles.pullBar} />
        
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerTitle}>
            <ShoppingCart size={22} color="#0A2321" />
            <h2 style={styles.headerText}>ตะกร้าของคุณ</h2>
            <span style={styles.itemCountBadge}>{cart.length}</span>
          </div>
          <button style={styles.closeCircle} onClick={onClose}><X size={20} /></button>
        </div>

        {/* List Content */}
        <div style={styles.scrollContent}>
          {cart.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIconWrapper}>
                <ShoppingCart size={48} color="#E0E0E0" />
              </div>
              <p style={styles.emptyText}>ยังไม่มีรายการในตะกร้า</p>
            </div>
          ) : (
            <div style={styles.itemList}>
              {cart.map((item) => {
                const p = Number(item.price) || 0;
                const s = item.isSpecial ? Number(item.priceSpecial || 0) : 0;
                const e = Number(item.selectedMeat?.extra) || 0;
                const linePrice = (p + s + e) * item.quantity;

                return (
                  <div key={item.cartId} style={styles.itemCard}>
                    <div style={styles.itemMainInfo}>
                      <div style={styles.nameRow}>
                        <span style={styles.itemName}>{item.name}</span>
                        {item.isSpecial && <span style={styles.specialTag}>พิเศษ</span>}
                      </div>
                      
                      <div style={styles.optionsLine}>
                        {item.selectedMeat?.name}
                        {item.spicyLevel && ` • เผ็ด${item.spicyLevel}`}
                      </div>
                      
                      {item.note && (
                        <div style={styles.noteLine}>"{item.note}"</div>
                      )}

                      <div style={styles.priceAndEdit}>
                        <span style={styles.linePrice}>฿{linePrice.toLocaleString()}</span>
                        <button onClick={() => onEdit(item)} style={styles.editLink}>
                          <Edit3 size={14} /> แก้ไข
                        </button>
                      </div>
                    </div>

                    <div style={styles.itemActions}>
                      <div style={styles.stepper}>
                        <button style={styles.stepBtn} onClick={() => onUpdateQuantity(item.cartId, -1)}>
                          <Minus size={14} strokeWidth={3} />
                        </button>
                        <span style={styles.qtyText}>{item.quantity}</span>
                        <button style={styles.stepBtn} onClick={() => onUpdateQuantity(item.cartId, 1)}>
                          <Plus size={14} strokeWidth={3} />
                        </button>
                      </div>
                      <button onClick={() => onRemove(item.cartId)} style={styles.deleteBtn}>
                        <Trash2 size={18} color="#FF5252" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Checkout */}
        <div style={styles.footer}>
          <div style={styles.totalContainer}>
            <span style={styles.totalLabel}>ราคาสุทธิ</span>
            <span style={styles.totalAmount}>฿{totalPrice.toLocaleString()}</span>
          </div>
          <button 
            style={{ ...styles.checkoutBtn, opacity: cart.length === 0 ? 0.6 : 1 }} 
            onClick={onCheckout}
            disabled={cart.length === 0}
          >
            สั่งซื้อรายการทั้งหมด
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end' },
  bottomSheet: { background: '#FFF', width: '100%', borderTopLeftRadius: '32px', borderTopRightRadius: '32px', maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  pullBar: { width: '40px', height: '5px', background: '#E0E0E0', borderRadius: '10px', margin: '12px auto', flexShrink: 0 },
  
  header: { padding: '10px 24px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F5F5F5' },
  headerTitle: { display: 'flex', alignItems: 'center', gap: '12px' },
  headerText: { fontSize: '20px', fontWeight: '800', color: '#1A1A1A', margin: 0 },
  itemCountBadge: { background: '#F0F7F6', color: '#0A2321', fontSize: '12px', fontWeight: '800', padding: '2px 10px', borderRadius: '10px' },
  closeCircle: { width: '36px', height: '36px', borderRadius: '50%', background: '#F5F5F5', border: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' },

  scrollContent: { flex: 1, overflowY: 'auto', padding: '20px 24px' },
  emptyState: { textAlign: 'center', padding: '60px 0' },
  emptyIconWrapper: { width: '80px', height: '80px', background: '#F9FAFA', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 16px' },
  emptyText: { color: '#999', fontSize: '15px' },

  itemList: { display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '140px' },
  itemCard: { background: '#FFF', border: '1px solid #F0F0F0', borderRadius: '20px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemMainInfo: { flex: 1 },
  nameRow: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' },
  itemName: { fontSize: '16px', fontWeight: '700', color: '#1A1A1A' },
  specialTag: { background: '#FFF3E0', color: '#E65100', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '6px' },
  optionsLine: { fontSize: '13px', color: '#666', marginBottom: '4px' },
  noteLine: { fontSize: '12px', color: '#D4AF37', fontStyle: 'italic', marginBottom: '10px' },
  priceAndEdit: { display: 'flex', alignItems: 'center', gap: '12px' },
  linePrice: { fontSize: '16px', fontWeight: '800', color: '#0A2321' },
  editLink: { border: 'none', background: 'none', color: '#007AFF', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', padding: 0 },

  itemActions: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' },
  stepper: { display: 'flex', alignItems: 'center', background: '#F5F5F5', borderRadius: '12px', padding: '4px' },
  stepBtn: { width: '30px', height: '30px', borderRadius: '8px', border: 'none', background: '#FFF', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
  qtyText: { width: '30px', textAlign: 'center', fontSize: '14px', fontWeight: '700', color: '#1A1A1A' },
  deleteBtn: { padding: '8px', border: 'none', background: 'none', cursor: 'pointer' },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, background: '#FFF', padding: '20px 24px 40px', borderTop: '1px solid #F0F0F0' },
  totalContainer: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '20px' },
  totalLabel: { fontSize: '14px', color: '#666', fontWeight: '500' },
  totalAmount: { fontSize: '28px', fontWeight: '800', color: '#0A2321', lineHeight: 1 },
  checkoutBtn: { width: '100%', height: '56px', background: '#0A2321', color: '#D4AF37', border: 'none', borderRadius: '18px', fontSize: '17px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 10px 20px rgba(10,35,33,0.15)' }
};

export default CartModal;