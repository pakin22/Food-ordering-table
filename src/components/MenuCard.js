import React from 'react';

const MenuCard = ({ item, onSelect }) => {
  // ตรวจสอบสถานะว่าเมนูนี้หมดหรือไม่
  const isOutOfStock = item.status === 'out_of_stock';
  
  // กำหนดรูปภาพสำรองเมื่อรูปหลักโหลดไม่ได้ 
  // แนะนำให้ใช้รูป Logo ร้าน หรือรูป "No Image" ที่เก็บไว้ในเครื่อง (folder public)
  const defaultImg = "https://developers.google.com/static/maps/documentation/streetview/images/error-image-generic.png";

  return (
    <div 
      style={{
        ...styles.foodCard, 
        ...(isOutOfStock ? styles.outOfStockCard : {}) 
      }} 
      onClick={() => !isOutOfStock && onSelect(item)}
    >
      {/* ส่วนป้ายเมนูแนะนำ */}
      {item.isRecommended && !isOutOfStock && (
        <div style={styles.recommendedBadge}>แนะนำ</div>
      )}
      
      {/* ส่วนรูปภาพอาหาร */}
      <div style={styles.imgContainer}>
        <img 
  // ตรวจสอบทั้ง item.imageUrl (จาก modal ใหม่) และ item.image (จากระบบเก่า)
  src={item.imageUrl || item.image || defaultImg} 
  style={{
    ...styles.foodImg,
    filter: isOutOfStock ? 'grayscale(100%)' : 'none'
  }} 
  alt={item.name} 
  onError={(e) => {
    if (e.target.src !== defaultImg) {
      e.target.onerror = null;
      e.target.src = defaultImg;
    }
  }}
/>
        
        {/* Overlay แสดงข้อความสินค้าหมด */}
        {isOutOfStock && (
          <div style={styles.outOfStockOverlay}>
            <span style={styles.outOfStockText}>สินค้าหมด</span>
          </div>
        )}
      </div>
      
      {/* ส่วนข้อมูลอาหาร */}
      <div style={styles.foodInfo}>
        <h4 style={styles.foodName}>{item.name}</h4>
        
        {/* รายละเอียดสั้นๆ ของอาหาร */}
        <p style={styles.shortDesc}>
          {item.description || 'เมนูแนะนำ รสชาติกลมกล่อม สดใหม่ทุกวัน'}
        </p>

        <div style={styles.priceRow}>
          <div style={styles.priceContainer}>
            <span style={styles.currency}>฿</span>
            <span style={styles.priceText}>{item.price}</span>
          </div>
          
          {/* ปุ่ม Action */}
          {!isOutOfStock ? (
            <div style={styles.plusIcon}>+</div>
          ) : (
            <div style={styles.disabledIcon}>✕</div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  foodCard: { 
    background: '#fff', 
    borderRadius: '24px', 
    overflow: 'hidden', 
    position: 'relative', 
    cursor: 'pointer', 
    boxShadow: '0 8px 20px rgba(0,0,0,0.06)',
    transition: 'all 0.3s ease',
    border: '1px solid #f0f0f0',
    display: 'flex',
    flexDirection: 'column',
    height: '100%'
  },
  outOfStockCard: {
    cursor: 'not-allowed',
    opacity: 0.85
  },
  recommendedBadge: {
    position: 'absolute',
    top: '12px',
    left: '12px',
    background: 'linear-gradient(135deg, #D4AF37, #B8860B)',
    color: '#fff',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '600',
    zIndex: 2,
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)'
  },
  imgContainer: {
    width: '100%',
    height: '140px',
    overflow: 'hidden',
    position: 'relative',
    background: '#f8f8f8'
  },
  foodImg: { 
    width: '100%', 
    height: '100%', 
    objectFit: 'cover',
    transition: 'transform 0.5s ease'
  },
  outOfStockOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1
  },
  outOfStockText: {
    color: '#fff',
    background: 'rgba(0,0,0,0.7)',
    padding: '5px 15px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: 'bold',
    border: '1px solid rgba(255,255,255,0.3)'
  },
  foodInfo: { 
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1
  },
  foodName: { 
    margin: '0 0 4px 0', 
    fontSize: '15.5px', 
    fontWeight: '600', 
    color: '#004D40', // สีเขียวเข้ม
    display: '-webkit-box',
    WebkitLineClamp: 1,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  },
  shortDesc: {
    fontSize: '11.5px',
    color: '#777',
    margin: '0 0 12px 0',
    fontWeight: '300',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    lineHeight: '1.4',
    height: '32px'
  },
  priceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto'
  },
  priceContainer: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '2px'
  },
  currency: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#D4AF37' // สีทอง
  },
  priceText: { 
    color: '#D4AF37',
    fontWeight: 'bold', 
    fontSize: '19px' 
  },
  plusIcon: { 
    background: '#004D40', 
    color: '#D4AF37',
    width: '32px', 
    height: '32px', 
    borderRadius: '50%', 
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '22px',
    fontWeight: '500',
    border: '1.5px solid #D4AF37',
    boxShadow: '0 4px 10px rgba(0,77,64,0.2)'
  },
  disabledIcon: {
    background: '#f0f0f0',
    color: '#ccc',
    width: '32px', 
    height: '32px', 
    borderRadius: '50%', 
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '14px',
    border: '1.5px solid #eee'
  }
};

export default MenuCard;