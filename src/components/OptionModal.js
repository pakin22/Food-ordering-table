import React, { useState, useMemo } from 'react';
import { X, Plus, Minus, Check, MessageSquare } from 'lucide-react';

// กำหนดรูปภาพสำรองในกรณีที่โหลดรูปไม่สำเร็จ หรือไม่มีรูป
const defaultImg = "https://developers.google.com/static/maps/documentation/streetview/images/error-image-generic.png";

const OptionModal = ({ item, onClose, onConfirm }) => {
  // การตั้งค่าตัวเลือกเนื้อสัตว์และความเผ็ด
  const meatOptions = item.availableMeats || [];
  const spicyOptions = useMemo(() => {
    if (!item.availableSpicy) return ["ไม่เผ็ด", "เผ็ดน้อย", "เผ็ดปกติ", "เผ็ดมาก"];
    return item.availableSpicy.split(',').map(s => s.trim());
  }, [item.availableSpicy]);

  // State สำหรับเก็บค่าที่ผู้ใช้เลือก
  const [isSpecial, setIsSpecial] = useState(item.isSpecial || false);
  const [selectedMeat, setSelectedMeat] = useState(item.selectedMeat || null);
  const [spicyLevel, setSpicyLevel] = useState(item.spicyLevel || spicyOptions[2]);
  const [quantity, setQuantity] = useState(item.quantity || 1);
  const [note, setNote] = useState(item.note || "");

  // คำนวณราคา
  const basePrice = Number(item.price || 0);
  const specialAddon = isSpecial ? Number(item.priceSpecial || 0) : 0;
  const meatExtra = selectedMeat ? Number(selectedMeat.extra || 0) : 0;
  
  const pricePerUnit = basePrice + specialAddon + meatExtra;
  const totalPrice = pricePerUnit * quantity;

  // ฟังก์ชันยืนยันการเลือก
  const handleConfirm = () => {
    if (meatOptions.length > 0 && !selectedMeat) {
      alert("กรุณาเลือกเนื้อสัตว์");
      return;
    }

    // ส่งค่ากลับไปยัง Component หลัก
    onConfirm(
      item, 
      selectedMeat, 
      spicyLevel, 
      quantity, 
      note, 
      isSpecial
    );
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.bottomSheet}>
        <div style={styles.pullBar} />
        
        <div style={styles.scrollContent}>
          <div style={styles.header}>
            <div style={styles.imgWrapper}>
              {/* ปรับปรุง src ให้รองรับ imageUrl จากการอัปโหลดใหม่ และเพิ่ม fallback */}
              <img 
                src={item.imageUrl || item.image || defaultImg} 
                style={styles.image} 
                alt={item.name} 
                onError={(e) => {
                  if (e.target.src !== defaultImg) {
                    e.target.onerror = null;
                    e.target.src = defaultImg;
                  }
                }}
              />
              <button style={styles.closeCircle} onClick={onClose}>
                <X size={20} color="#000" />
              </button>
            </div>
            <div style={styles.titleBlock}>
              <div style={styles.titleRow}>
                <h1 style={styles.itemName}>{item.name}</h1>
                <div style={styles.mainPriceBadge}>฿{basePrice.toLocaleString()}</div>
              </div>
              <p style={styles.itemDescription}>{item.description || "คัดสรรวัตถุดิบคุณภาพดีเพื่อคุณ"}</p>
            </div>
          </div>

          <div style={styles.contentBody}>
            {/* 1. เลือกขนาด (ธรรมดา/พิเศษ) */}
            {item.hasSpecial && (
              <section style={styles.section}>
                <div style={styles.sectionTitleRow}>
                  <h3 style={styles.sectionTitle}>เลือกขนาด</h3>
                  <span style={styles.requiredTag}>จำเป็น</span>
                </div>
                <div style={styles.verticalStack}>
                  <div onClick={() => setIsSpecial(false)} style={!isSpecial ? styles.cardActive : styles.card}>
                    <div style={styles.optionInfo}>
                      {!isSpecial ? <Check size={18} style={styles.checkIcon} /> : <div style={styles.uncheckCircle} />}
                      <span style={styles.optionLabel}>ธรรมดา</span>
                    </div>
                  </div>
                  <div onClick={() => setIsSpecial(true)} style={isSpecial ? styles.cardActive : styles.card}>
                    <div style={styles.optionInfo}>
                      {isSpecial ? <Check size={18} style={styles.checkIcon} /> : <div style={styles.uncheckCircle} />}
                      <span style={styles.optionLabel}>พิเศษ</span>
                    </div>
                    <span style={styles.optionPrice}>+฿{item.priceSpecial?.toLocaleString()}</span>
                  </div>
                </div>
              </section>
            )}

            {/* 2. เลือกเนื้อสัตว์ */}
            {meatOptions.length > 0 && (
              <section style={styles.section}>
                <div style={styles.sectionTitleRow}>
                  <h3 style={styles.sectionTitle}>เลือกเนื้อสัตว์</h3>
                  <span style={styles.requiredTag}>จำเป็น</span>
                </div>
                <div style={styles.verticalStack}>
                  {meatOptions.map((opt, i) => {
                    const isSelected = selectedMeat?.name === opt.name;
                    return (
                      <div key={i} onClick={() => setSelectedMeat(opt)} style={isSelected ? styles.cardActive : styles.card}>
                        <div style={styles.optionInfo}>
                          {isSelected ? <Check size={18} style={styles.checkIcon} /> : <div style={styles.uncheckCircle} />}
                          <span style={styles.optionLabel}>{opt.name}</span>
                        </div>
                        <span style={styles.optionPrice}>{opt.extra > 0 ? `+฿${opt.extra}` : ''}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. ระดับความเผ็ด */}
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>ระดับความเผ็ด</h3>
              <div style={styles.verticalStack}>
                {spicyOptions.map((level, i) => {
                  const isSelected = spicyLevel === level;
                  return (
                    <div key={i} onClick={() => setSpicyLevel(level)} style={isSelected ? styles.cardActive : styles.card}>
                      <div style={styles.optionInfo}>
                        {isSelected ? <Check size={18} style={styles.checkIcon} /> : <div style={styles.uncheckCircle} />}
                        <span style={styles.optionLabel}>{level}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. หมายเหตุเพิ่มเติม */}
            <section style={styles.section}>
              <div style={styles.sectionTitleRow}>
                <h3 style={styles.sectionTitle}>รายละเอียดเพิ่มเติม</h3>
                <MessageSquare size={16} color="#999" />
              </div>
              <textarea
                style={styles.inputArea}
                placeholder="เช่น ไม่ใส่ผัก, เผ็ดน้อยๆ..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </section>
          </div>
        </div>

        {/* Footer ส่วนควบคุมจำนวนและปุ่มกด */}
        <div style={styles.footer}>
          <div style={styles.footerFlex}>
            <div style={styles.quantityControl}>
              <button style={styles.qtyBtn} onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={18} /></button>
              <span style={styles.qtyText}>{quantity}</span>
              <button style={styles.qtyBtn} onClick={() => setQuantity(quantity + 1)}><Plus size={18} /></button>
            </div>
            
            <button onClick={handleConfirm} style={styles.mainActionBtn}>
              <div style={styles.btnContent}>
                <span style={styles.btnText}>{item.isEditing ? 'บันทึกการแก้ไข' : 'เพิ่มลงตะกร้า'}</span>
                <div style={styles.btnSeparator} />
                <span style={styles.btnFinalPrice}>฿{totalPrice.toLocaleString()}</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end' },
  bottomSheet: { background: '#FFF', width: '100%', borderTopLeftRadius: '32px', borderTopRightRadius: '32px', maxHeight: '94vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' },
  pullBar: { width: '40px', height: '5px', background: '#E0E0E0', borderRadius: '10px', margin: '12px auto', flexShrink: 0 },
  scrollContent: { overflowY: 'auto', flex: 1 },
  header: { padding: '0 20px' },
  imgWrapper: { position: 'relative', height: '240px', marginBottom: '20px' },
  image: { width: '100%', height: '100%', objectFit: 'cover', borderRadius: '24px' },
  closeCircle: { position: 'absolute', top: '12px', right: '12px', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
  titleBlock: { marginBottom: '24px' },
  titleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  itemName: { fontSize: '24px', fontWeight: '800', color: '#1A1A1A', margin: 0, letterSpacing: '-0.5px' },
  mainPriceBadge: { fontSize: '20px', fontWeight: '800', color: '#0A2321', background: '#F0F7F6', padding: '4px 12px', borderRadius: '12px' },
  itemDescription: { fontSize: '15px', color: '#666', lineHeight: '1.5', margin: 0 },
  contentBody: { padding: '0 20px 140px 20px' },
  section: { marginBottom: '32px' },
  sectionTitleRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' },
  sectionTitle: { fontSize: '17px', fontWeight: '700', color: '#1A1A1A', margin: 0 },
  requiredTag: { fontSize: '11px', fontWeight: '700', color: '#0A2321', background: '#F0F2F2', padding: '4px 10px', borderRadius: '20px' },
  verticalStack: { display: 'flex', flexDirection: 'column', gap: '10px' },
  card: { padding: '16px 20px', borderRadius: '18px', background: '#FFF', border: '1px solid #EEE', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: 'all 0.15s ease' },
  cardActive: { padding: '16px 20px', borderRadius: '18px', background: '#F5F9F8', border: '2px solid #0A2321', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' },
  optionInfo: { display: 'flex', alignItems: 'center', gap: '12px' },
  optionLabel: { fontSize: '16px', fontWeight: '600', color: '#333' },
  optionPrice: { fontSize: '15px', color: '#666', fontWeight: '500' },
  checkIcon: { color: '#0A2321', background: '#FFF', borderRadius: '50%', padding: '2px' },
  uncheckCircle: { width: '22px', height: '22px', borderRadius: '50%', border: '2px solid #EEE' },
  inputArea: { width: '100%', padding: '16px', borderRadius: '18px', border: '1px solid #EAEAEA', background: '#F9F9F9', minHeight: '100px', fontSize: '15px', outline: 'none', resize: 'none', boxSizing: 'border-box', color: '#333' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, background: '#FFF', padding: '20px 20px 40px', borderTop: '1px solid #F0F0F0' },
  footerFlex: { display: 'flex', gap: '16px', alignItems: 'center' },
  quantityControl: { display: 'flex', alignItems: 'center', background: '#F5F5F5', borderRadius: '20px', padding: '6px' },
  qtyBtn: { width: '42px', height: '42px', borderRadius: '16px', border: 'none', background: '#FFF', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.05)' },
  qtyText: { fontSize: '18px', fontWeight: '700', width: '40px', textAlign: 'center', color: '#1A1A1A' },
  mainActionBtn: { flex: 1, background: '#0A2321', borderRadius: '20px', height: '56px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  btnContent: { display: 'flex', alignItems: 'center', gap: '16px', color: '#D4AF37' },
  btnText: { fontSize: '16px', fontWeight: '700' },
  btnSeparator: { width: '1px', height: '20px', background: 'rgba(212,175,55,0.3)' },
  btnFinalPrice: { fontSize: '19px', fontWeight: '800' }
};

export default OptionModal;