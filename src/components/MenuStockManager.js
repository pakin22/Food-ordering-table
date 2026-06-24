import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebaseConfig';
import { 
  collection, query, onSnapshot, doc, 
  updateDoc, deleteDoc, addDoc, serverTimestamp, getDocs, orderBy 
} from 'firebase/firestore';
import { 
  Package, Search, Star, Loader2, 
  Edit3, Trash2, PlusCircle, 
  Eye, EyeOff, Filter, Utensils
} from 'lucide-react';

import AddMenuModal from './AddMenuModal';
import AddMeatModal from './AddMeatModal';
const MenuStockManager = () => {
  const [menus, setMenus] = useState([]);
  const [meats, setMeats] = useState([]); // สำหรับเนื้อสัตว์
  const [categories, setCategories] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isMeatModalOpen, setIsMeatModalOpen] = useState(false); // เพิ่ม
  const [meatToEdit, setMeatToEdit] = useState(null); // เพิ่ม
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', category: '' });
  const [menuToEditFull, setMenuToEditFull] = useState(null);

  // 1. ดึงข้อมูลเมนูแบบ Real-time
  useEffect(() => {
    const q = query(collection(db, "menus"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const menuData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMenus(menuData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching menus:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. ดึงข้อมูลเนื้อสัตว์แบบ Real-time
  useEffect(() => {
    const q = query(collection(db, "meats"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMeats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // 3. ดึงข้อมูลหมวดหมู่
  useEffect(() => {
    const fetchCats = async () => {
      const q = query(collection(db, "categories"), orderBy("name", "asc"));
      const snap = await getDocs(q);
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCats();
  }, [editingMenu]);

  const saveAuditLog = async (action, details) => {
    try {
      await addDoc(collection(db, "logs"), {
        action, details, timestamp: serverTimestamp(),
        userName: "Admin", module: "Stock Management"
      });
    } catch (err) { console.error(err); }
  };

  // --- Actions ---
  
  const toggleStock = async (menuId, currentStatus, menuName) => {
    const newStatus = !currentStatus;
    try {
      await updateDoc(doc(db, "menus", menuId), { inStock: newStatus });
      await saveAuditLog('UPDATE_STOCK', `เปลี่ยนสถานะ "${menuName}" เป็น ${newStatus ? 'เปิดขาย' : 'ปิดขาย'}`);
    } catch (err) {
      alert("ไม่สามารถอัปเดตสต็อกได้");
    }
  };

  const toggleMeatStock = async (meatId, currentStatus, meatName) => {
    try {
      await updateDoc(doc(db, "meats", meatId), { inStock: !currentStatus });
      await saveAuditLog('UPDATE_MEAT_STOCK', `เปลี่ยนสถานะเนื้อสัตว์ "${meatName}" เป็น ${!currentStatus ? 'เปิด' : 'ปิด'}`);
    } catch (err) {
      alert("ไม่สามารถอัปเดตสถานะเนื้อสัตว์ได้");
    }
  };

  const handleDelete = async (menuId, menuName) => {
    if (window.confirm(`ยืนยันการลบเมนู "${menuName}"? ข้อมูลจะหายไปถาวร`)) {
      try {
        await deleteDoc(doc(db, "menus", menuId));
        await saveAuditLog('DELETE_MENU', `ลบเมนู "${menuName}"`);
      } catch (err) { alert("เกิดข้อผิดพลาด"); }
    }
  };

  const startEdit = (menu) => {
    setEditingMenu(menu.id);
    setEditForm({ name: menu.name, category: menu.category || '' });
    setMenuToEditFull(menu);
    setIsAddModalOpen(true); 
  };

  const filteredMenus = useMemo(() => {
    return menus.filter(menu => {
      const matchesSearch = menu.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = 
        filterStatus === 'all' ? true :
        filterStatus === 'inStock' ? (menu.inStock !== false) : (menu.inStock === false);
      return matchesSearch && matchesFilter;
    });
  }, [menus, searchTerm, filterStatus]);

  if (loading) return (
    <div style={localStyles.loadingContainer}>
      <Loader2 size={40} className="animate-spin" style={{ color: '#3182CE' }} />
      <p style={{ fontWeight: '600' }}>กำลังเตรียมข้อมูลคลังอาหาร...</p>
    </div>
  );

  return (
    <section style={localStyles.container}>
      {/* Header */}
      <div style={localStyles.header}>
        <div>
          <h2 style={localStyles.titleText}>คลังเมนูอาหาร</h2>
          <p style={localStyles.subtitle}>จัดการรายการอาหารและการเปิด-ปิดการขายรายวัน</p>
        </div>
        <button onClick={() => { setMenuToEditFull(null); setIsAddModalOpen(true); }} style={localStyles.addMenuBtn}>
          <PlusCircle size={20} /> <span>เพิ่มเมนูใหม่</span>
        </button>
      </div>

      {/* Meat Stock Quick Access (NEW FEATURE) */}
      <div style={localStyles.meatSection}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
    <h3 style={{ ...localStyles.meatTitle, margin: 0 }}><Utensils size={18} /> จัดการวัตถุดิบ (เนื้อสัตว์)</h3>
    
    {/* ปุ่มสำหรับเปิด Modal เพิ่มวัตถุดิบ */}
    <button 
      onClick={() => { setMeatToEdit(null); setIsMeatModalOpen(true); }}
      style={{ padding: '6px 12px', borderRadius: '8px', background: '#F1F5F9', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}
    >
      + เพิ่มชนิดเนื้อ
    </button>
  </div>

  <div style={localStyles.meatGrid}>
    {meats.map((meat) => (
      <div 
        key={meat.id} 
        style={{
          ...localStyles.meatCard,
          backgroundColor: meat.inStock !== false ? '#F0FDF4' : '#FEF2F2',
          borderColor: meat.inStock !== false ? '#BBF7D0' : '#FECACA',
          position: 'relative' // เพิ่มเพื่อให้จัดวางปุ่มลบได้
        }}
      >
        <div onClick={() => toggleMeatStock(meat.id, meat.inStock !== false, meat.name)} style={{ flex: 1 }}>
          <span style={{ fontWeight: '700', fontSize: '14px', color: meat.inStock !== false ? '#166534' : '#991B1B' }}>
            {meat.name}
          </span>
        </div>
        
        {/* ปุ่มแก้ไขเล็กๆ */}
        <button 
          onClick={(e) => { e.stopPropagation(); setMeatToEdit(meat); setIsMeatModalOpen(true); }}
          style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
        >
          <Edit3 size={14} color="#64748B" />
        </button>
      </div>
    ))}
  </div>
</div>
    
      {/* Toolbar */}
      <div style={localStyles.toolbar}>
        <div style={localStyles.searchWrapper}>
          <Search size={18} color="#94A3B8" />
          <input 
            placeholder="ค้นหาชื่อเมนู..." 
            style={localStyles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={localStyles.filterWrapper}>
          <Filter size={16} color="#64748B" />
          <select 
            style={localStyles.filterSelect}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">สถานะทั้งหมด</option>
            <option value="inStock">เฉพาะที่เปิดขาย</option>
            <option value="outOfStock">เฉพาะที่ปิดขาย (หมด)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div style={localStyles.card}>
        <div style={{ overflowX: 'auto' }}>
          <table style={localStyles.table}>
            <thead>
              <tr style={localStyles.tableHeaderRow}>
                <th style={localStyles.th}>เมนู</th>
                <th style={localStyles.th}>หมวดหมู่</th>
                <th style={localStyles.th}>สถานะการขาย</th>
                <th style={{ ...localStyles.th, textAlign: 'right' }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filteredMenus.length > 0 ? (
                filteredMenus.map((menu) => (
                  <tr key={menu.id} style={localStyles.tableRow}>
                    <td style={localStyles.td}>
                      <div style={localStyles.menuItemCell}>
                        <div style={localStyles.menuAvatar}>
                          {menu.name.charAt(0)}
                        </div>
                        <div>
                          <div style={localStyles.menuNameGroup}>
                            <span style={localStyles.menuName}>{menu.name}</span>
                            {menu.isSpecial && <Star size={14} fill="#FBBF24" color="#FBBF24" />}
                          </div>
                          <span style={localStyles.priceTag}>฿{menu.price}</span>
                        </div>
                      </div>
                    </td>
                    <td style={localStyles.td}>
                      <span style={localStyles.categoryBadge}>{menu.category || 'ไม่มีหมวดหมู่'}</span>
                    </td>
                    <td style={localStyles.td}>
                      <div 
                        style={localStyles.toggleContainer}
                        onClick={() => toggleStock(menu.id, menu.inStock !== false, menu.name)}
                      >
                        <div style={{
                          ...localStyles.toggleTrack,
                          backgroundColor: menu.inStock !== false ? '#4ADE80' : '#CBD5E1'
                        }}>
                          <div style={{
                            ...localStyles.toggleThumb,
                            transform: menu.inStock !== false ? 'translateX(20px)' : 'translateX(2px)'
                          }} />
                        </div>
                        <span style={{
                          ...localStyles.toggleLabel,
                          color: menu.inStock !== false ? '#166534' : '#64748B'
                        }}>
                          {menu.inStock !== false ? 'เปิดขายอยู่' : 'ปิดการขาย'}
                        </span>
                      </div>
                    </td>
                    <td style={{ ...localStyles.td, textAlign: 'right' }}>
                      <div style={localStyles.actionGroup}>
                        <button onClick={() => startEdit(menu)} style={localStyles.editBtn} title="แก้ไข">
                          <Edit3 size={18} />
                        </button>
                        <button onClick={() => handleDelete(menu.id, menu.name)} style={localStyles.deleteBtn} title="ลบ">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" style={localStyles.emptyState}>
                    <Package size={48} color="#E2E8F0" style={{ marginBottom: '12px' }} />
                    <p>ไม่พบรายการเมนูที่ค้นหา</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddMenuModal 
        isOpen={isAddModalOpen} 
        onClose={() => { setIsAddModalOpen(false); setMenuToEditFull(null); }} 
        editData={menuToEditFull}
      />

      <AddMeatModal 
        isOpen={isMeatModalOpen} 
        onClose={() => setIsMeatModalOpen(false)} 
        editData={meatToEdit}
      />
    </section>
  );
};

const localStyles = {
  container: { padding: '32px 24px', maxWidth: '1100px', margin: '0 auto', minHeight: '100vh' },
  loadingContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px', color: '#64748B' },
  
  header: { marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' },
  titleText: { margin: '0 0 4px 0', fontSize: '28px', fontWeight: '850', color: '#0F172A', letterSpacing: '-0.5px' },
  subtitle: { margin: 0, color: '#64748B', fontSize: '14px' },
  
  meatSection: { marginBottom: '24px', padding: '20px', background: '#FFF', borderRadius: '24px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' },
  meatTitle: { margin: '0 0 16px 0', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#475569' },
  meatGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px' },
  meatCard: { padding: '12px 16px', borderRadius: '14px', border: '2px solid', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s ease', userSelect: 'none' },

  addMenuBtn: { background: '#0F172A', color: '#FFF', border: 'none', padding: '12px 24px', borderRadius: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)' },
  
  toolbar: { display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' },
  searchWrapper: { flex: 2, display: 'flex', alignItems: 'center', gap: '12px', background: '#FFF', padding: '0 16px', borderRadius: '16px', border: '1px solid #E2E8F0', minWidth: '300px' },
  searchInput: { border: 'none', outline: 'none', width: '100%', height: '50px', fontSize: '15px', background: 'transparent' },
  filterWrapper: { flex: 1, display: 'flex', alignItems: 'center', gap: '10px', background: '#FFF', padding: '0 16px', borderRadius: '16px', border: '1px solid #E2E8F0', minWidth: '200px' },
  filterSelect: { border: 'none', outline: 'none', width: '100%', height: '50px', fontSize: '14px', fontWeight: '600', color: '#334155', background: 'transparent', cursor: 'pointer' },
  
  card: { background: '#FFF', borderRadius: '24px', border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeaderRow: { background: '#F8FAFC' },
  th: { padding: '18px 24px', fontSize: '12px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase', textAlign: 'left', borderBottom: '1px solid #E2E8F0' },
  tableRow: { borderBottom: '1px solid #F1F5F9', transition: 'all 0.2s' },
  td: { padding: '16px 24px', verticalAlign: 'middle' },
  
  menuItemCell: { display: 'flex', alignItems: 'center', gap: '14px' },
  menuAvatar: { width: '40px', height: '40px', borderRadius: '12px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', color: '#64748B', border: '1px solid #E2E8F0' },
  menuNameGroup: { display: 'flex', alignItems: 'center', gap: '6px' },
  menuName: { fontWeight: '700', color: '#1E293B', fontSize: '15px' },
  priceTag: { fontSize: '13px', color: '#3B82F6', fontWeight: '600' },
  categoryBadge: { background: '#EFF6FF', color: '#1E40AF', padding: '6px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: '700' },
  
  toggleContainer: { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', width: 'fit-content' },
  toggleTrack: { width: '42px', height: '24px', borderRadius: '50px', position: 'relative', transition: 'all 0.3s ease' },
  toggleThumb: { width: '20px', height: '20px', background: '#FFF', borderRadius: '50%', position: 'absolute', top: '2px', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' },
  toggleLabel: { fontSize: '13px', fontWeight: '700' },

  actionGroup: { display: 'flex', gap: '8px', justifyContent: 'flex-end' },
  editBtn: { background: '#F1F5F9', border: 'none', padding: '10px', borderRadius: '12px', cursor: 'pointer', color: '#475569' },
  deleteBtn: { background: '#FFF1F2', border: 'none', padding: '10px', borderRadius: '12px', cursor: 'pointer', color: '#E11D48' },
  emptyState: { padding: '80px 0', textAlign: 'center', color: '#94A3B8', fontSize: '15px' },
};

export default MenuStockManager;