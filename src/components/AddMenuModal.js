import React, { useState, useEffect, useRef } from 'react';
import { db, storage } from '../firebaseConfig'; 
import { 
  collection, addDoc, doc, updateDoc, 
  serverTimestamp, query, orderBy, onSnapshot 
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { 
  X, PlusCircle, Save, Trash2, Plus, Utensils, Tag, Flame, 
  Coins, Edit3, Layers, Image as ImageIcon, Loader2, UploadCloud 
} from 'lucide-react';

const AddMenuModal = ({ isOpen, onClose, editData = null }) => {
  // --- States ---
  const [categories, setCategories] = useState([]);
  const [dbMeats, setDbMeats] = useState([]);
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  // Image States
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    category: '', 
    price: 60,
    priceSpecial: 10,
    hasSpecial: false,
    availableSpicy: 'ไม่เผ็ด, เผ็ดน้อย, เผ็ดปกติ, เผ็ดมาก',
    isSpecial: false,
    status: 'active',
    imageUrl: ''
  });

  const [meats, setMeats] = useState([]);

  // --- 1. ดึงข้อมูลแบบ Real-time ---
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribeCat = onSnapshot(
      query(collection(db, "categories"), orderBy("name", "asc")), 
      (snap) => setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );

    const unsubscribeMeat = onSnapshot(
      query(collection(db, "meats"), orderBy("name", "asc")), 
      (snap) => setDbMeats(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubscribeCat();
      unsubscribeMeat();
    };
  }, [isOpen]);

  // --- 2. เซ็ตข้อมูลเมื่อเปิด Modal ---
  useEffect(() => {
    if (isOpen) {
      if (editData) {
        setForm({
          name: editData.name || '',
          category: editData.category || '',
          price: editData.price || 0,
          priceSpecial: editData.priceSpecial || 0,
          hasSpecial: editData.hasSpecial || false,
          availableSpicy: editData.availableSpicy || 'ไม่เผ็ด, เผ็ดน้อย, เผ็ดปกติ, เผ็ดมาก',
          isSpecial: editData.isSpecial || false,
          status: editData.status || 'active',
          imageUrl: editData.imageUrl || ''
        });
        setMeats(editData.availableMeats || []);
        setImagePreview(editData.imageUrl || null);
      } else {
        setForm({
          name: '',
          category: categories.length > 0 ? categories[0].name : '',
          price: 60,
          priceSpecial: 10,
          hasSpecial: false,
          availableSpicy: 'ไม่เผ็ด, เผ็ดน้อย, เผ็ดปกติ, เผ็ดมาก',
          isSpecial: false,
          status: 'active',
          imageUrl: ''
        });
        setMeats([{ name: '', extra: 0 }]);
        setImagePreview(null);
      }
      setImageFile(null);
    }
  }, [isOpen, editData, categories]);

  // --- Image Handlers ---
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("ขนาดรูปภาพต้องไม่เกิน 2MB");
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // ฟังก์ชันสำคัญ: จัดการอัปโหลดและดึง URL
  const uploadImageProcess = async () => {
    if (!imageFile) return form.imageUrl; // ถ้าไม่มีการเลือกรูปใหม่ ใช้ URL เดิม
    
    try {
      const storageRef = ref(storage, `menus/${Date.now()}_${imageFile.name}`);
      const uploadTask = await uploadBytesResumable(storageRef, imageFile);
      const downloadURL = await getDownloadURL(uploadTask.ref);
      return downloadURL;
    } catch (error) {
      console.error("Upload error:", error);
      throw new Error("ไม่สามารถอัปโหลดรูปภาพได้");
    }
  };

  // --- Meat Handlers ---
  const addMeatField = () => setMeats([...meats, { name: '', extra: 0 }]);
  const removeMeatField = (index) => setMeats(meats.filter((_, i) => i !== index));
  const updateMeatField = (index, field, value) => {
    const newMeats = [...meats];
    newMeats[index][field] = field === 'extra' ? Number(value) : value;
    setMeats(newMeats);
  };

  // --- บันทึกข้อมูล ---
  const handleSave = async () => {
    if (!form.name.trim()) return alert("กรุณากรอกชื่อเมนู");
    let finalCategory = isAddingNewCategory ? newCategoryName.trim() : form.category;
    if (!finalCategory) return alert("กรุณาระบุหมวดหมู่");

    try {
      setIsUploading(true);
      
      // 1. อัปโหลดรูปภาพก่อน
      const finalImageUrl = await uploadImageProcess();

      // 2. ถ้ามีหมวดหมู่ใหม่ ให้สร้างก่อน
      if (isAddingNewCategory) {
        await addDoc(collection(db, "categories"), { 
          name: finalCategory, 
          createdAt: serverTimestamp() 
        });
      }

      // 3. เตรียมข้อมูล
      const finalData = {
        name: form.name.trim(),
        category: finalCategory,
        price: Number(form.price),
        priceSpecial: Number(form.priceSpecial),
        hasSpecial: form.hasSpecial,
        availableSpicy: form.availableSpicy,
        status: form.status,
        imageUrl: finalImageUrl,
        availableMeats: meats.filter(m => m.name.trim() !== ''),
        updatedAt: serverTimestamp()
      };

      // 4. บันทึกลง Firestore
      if (editData) {
        await updateDoc(doc(db, "menus", editData.id), finalData);
      } else {
        await addDoc(collection(db, "menus"), { 
          ...finalData, 
          inStock: true, 
          createdAt: serverTimestamp() 
        });
      }

      alert("บันทึกข้อมูลสำเร็จ");
      setIsAddingNewCategory(false);
      setNewCategoryName('');
      onClose();
    } catch (err) {
      console.error(err);
      alert(err.message || "เกิดข้อผิดพลาดในการบันทึก");
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={modalStyles.overlay}>
      <div style={modalStyles.content}>
        
        {/* Header */}
        <div style={modalStyles.header}>
          <div style={modalStyles.headerTitle}>
            <div style={{ ...modalStyles.iconCircle, background: editData ? '#F59E0B' : '#3B82F6' }}>
              {editData ? <Edit3 size={22} color="#FFF" /> : <PlusCircle size={22} color="#FFF" />}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '900', color: '#1E293B' }}>
                {editData ? `แก้ไข: ${editData.name}` : 'เพิ่มเมนูใหม่'}
              </h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748B' }}>เชื่อมโยงกับระบบสต็อกวัตถุดิบอัตโนมัติ</p>
            </div>
          </div>
          <button onClick={onClose} style={modalStyles.closeBtn}><X size={24} /></button>
        </div>
        
        <div style={modalStyles.body}>
          <div style={modalStyles.gridContainer}>
            
            {/* ฝั่งซ้าย: รูปภาพและข้อมูลพื้นฐาน */}
            <div style={modalStyles.column}>
              <div style={modalStyles.section}>
                <div style={modalStyles.sectionHeader}><ImageIcon size={18} color="#8B5CF6" /> รูปภาพเมนู</div>
                <div 
                  style={{...modalStyles.imagePicker, borderColor: imagePreview ? '#3B82F6' : '#E2E8F0'}}
                  onClick={() => !isUploading && fileInputRef.current.click()}
                >
                  {imagePreview ? (
                    <div style={modalStyles.imageWrapper}>
                      <img src={imagePreview} alt="Preview" style={modalStyles.previewImg} />
                      <div style={modalStyles.imageOverlay}><UploadCloud color="#FFF" /></div>
                    </div>
                  ) : (
                    <div style={modalStyles.imagePlaceholder}>
                      <UploadCloud size={32} color="#CBD5E1" />
                      <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>คลิกเพื่ออัปโหลดรูปภาพ</span>
                    </div>
                  )}
                </div>
                <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" style={{ display: 'none' }} />
              </div>

              <div style={modalStyles.section}>
                <div style={modalStyles.sectionHeader}><Utensils size={18} color="#3B82F6" /> ข้อมูลพื้นฐาน</div>
                <div style={modalStyles.formGroup}>
                  <label style={modalStyles.label}>ชื่อเมนูอาหาร</label>
                  <input 
                    placeholder="เช่น ข้าวกะเพรา..." 
                    style={modalStyles.input} 
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                  />
                </div>
                
                <div style={modalStyles.row}>
                  <div style={{ flex: 1 }}>
                    <label style={modalStyles.label}>ราคาปกติ (฿)</label>
                    <input 
                      type="number" 
                      style={modalStyles.input} 
                      value={form.price}
                      onChange={(e) => setForm({...form, price: e.target.value})}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={modalStyles.label}>สถานะเมนู</label>
                    <select style={modalStyles.selectInput} value={form.status} onChange={(e) => setForm({...form, status: e.target.value})}>
                      <option value="active">🟢 เปิดใช้งาน</option>
                      <option value="hidden">🔴 ซ่อนเมนู</option>
                    </select>
                  </div>
                </div>

                <div style={modalStyles.formGroup}>
                  <div style={modalStyles.flexBetween}>
                    <label style={modalStyles.label}>หมวดหมู่</label>
                    <button onClick={() => setIsAddingNewCategory(!isAddingNewCategory)} style={modalStyles.textBtn}>
                      {isAddingNewCategory ? 'เลือกที่มีอยู่' : '+ สร้างใหม่'}
                    </button>
                  </div>
                  {isAddingNewCategory ? (
                    <div style={modalStyles.inputHighlight}>
                      <input 
                        placeholder="ชื่อหมวดหมู่ใหม่..." 
                        style={modalStyles.transparentInput} 
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        autoFocus
                      />
                    </div>
                  ) : (
                    <div style={modalStyles.inputWithIcon}>
                      <Tag size={16} color="#94A3B8" />
                      <select 
                        style={modalStyles.selectInputBare} 
                        value={form.category}
                        onChange={(e) => setForm({...form, category: e.target.value})}
                      >
                        <option value="">-- เลือกหมวดหมู่ --</option>
                        {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ฝั่งขวา: รายละเอียดเสริม */}
            <div style={modalStyles.column}>
              <div style={modalStyles.section}>
                <div style={modalStyles.sectionHeader}><Flame size={18} color="#EF4444" /> ระดับความเผ็ด</div>
                <textarea 
                  style={modalStyles.textarea} 
                  value={form.availableSpicy}
                  onChange={(e) => setForm({...form, availableSpicy: e.target.value})}
                  placeholder="แยกด้วยเครื่องหมายคอมม่า เช่น ไม่เผ็ด, เผ็ดน้อย"
                />
              </div>

              <div style={modalStyles.section}>
                <div style={modalStyles.sectionHeader}><Coins size={18} color="#F59E0B" /> ตัวเลือกพิเศษ</div>
                <label style={{...modalStyles.checkboxCard, borderColor: form.hasSpecial ? '#3B82F6' : '#E2E8F0', background: form.hasSpecial ? '#EFF6FF' : '#FFF'}}>
                  <input 
                    type="checkbox"
                    checked={form.hasSpecial}
                    onChange={(e) => setForm({...form, hasSpecial: e.target.checked})}
                    style={modalStyles.checkbox}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '800', fontSize: '14px', color: '#1E293B' }}>ราคาเมนู "พิเศษ"</div>
                    {form.hasSpecial && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                        <span style={{ fontSize: '12px', color: '#64748B' }}>บวกเพิ่มจากปกติ:</span>
                        <input 
                          type="number"
                          style={{...modalStyles.input, padding: '6px 12px', width: '80px', background: '#FFF'}} 
                          value={form.priceSpecial}
                          onChange={(e) => setForm({...form, priceSpecial: e.target.value})}
                        />
                        <span style={{ fontWeight: '700' }}>฿</span>
                      </div>
                    )}
                  </div>
                </label>
              </div>

              <div style={modalStyles.section}>
                <div style={modalStyles.flexBetween}>
                  <div style={modalStyles.sectionHeader}><Layers size={18} color="#10B981" /> วัตถุดิบ (เชื่อมสต็อก)</div>
                  <button onClick={addMeatField} style={modalStyles.addMeatBtn}><Plus size={14} /> เพิ่มตัวเลือก</button>
                </div>
                <div style={modalStyles.meatList}>
                  {meats.map((meat, index) => (
                    <div key={index} style={modalStyles.meatRow}>
                      <select 
                        style={{ ...modalStyles.selectInput, flex: 3, background: '#FFF' }}
                        value={meat.name}
                        onChange={(e) => updateMeatField(index, 'name', e.target.value)}
                      >
                        <option value="">-- เลือกวัตถุดิบ --</option>
                        {dbMeats.map((dbM) => (
                          <option key={dbM.id} value={dbM.name}>
                            {dbM.name} {!dbM.inStock ? '(ของหมด 🔴)' : '(มีของ 🟢)'}
                          </option>
                        ))}
                      </select>
                      <div style={{ position: 'relative', flex: 1.5 }}>
                         <input 
                          type="number" 
                          placeholder="+0" 
                          style={{ ...modalStyles.input, textAlign: 'right', paddingRight: '25px', background: '#FFF' }}
                          value={meat.extra}
                          onChange={(e) => updateMeatField(index, 'extra', e.target.value)}
                        />
                        <span style={modalStyles.inputUnit}>฿</span>
                      </div>
                      <button onClick={() => removeMeatField(index)} style={modalStyles.deleteBtn}><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div style={modalStyles.footer}>
            <button 
              onClick={handleSave} 
              disabled={isUploading}
              style={{
                ...modalStyles.saveBtn, 
                background: editData ? '#F59E0B' : '#1E293B',
                opacity: isUploading ? 0.7 : 1,
                cursor: isUploading ? 'not-allowed' : 'pointer'
              }}
            >
              {isUploading ? (
                <><Loader2 className="spin" size={20} /> กำลังบันทึกข้อมูล...</>
              ) : (
                <><Save size={20} /> {editData ? 'อัปเดตข้อมูลเมนู' : 'เพิ่มเมนูลงในระบบ'}</>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
};

const modalStyles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(8px)', padding: '20px' },
  content: { background: '#FFF', width: '100%', maxWidth: '950px', borderRadius: '32px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', maxHeight: '95vh', display: 'flex', flexDirection: 'column' },
  header: { padding: '20px 32px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FFF' },
  headerTitle: { display: 'flex', alignItems: 'center', gap: '16px' },
  iconCircle: { width: '48px', height: '48px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: { padding: '24px 32px', overflowY: 'auto', background: '#F8FAFC' },
  gridContainer: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' },
  column: { display: 'flex', flexDirection: 'column', gap: '24px' },
  section: { background: '#FFF', borderRadius: '24px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' },
  sectionHeader: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: '800', color: '#334155', marginBottom: '16px' },
  imagePicker: { width: '100%', height: '220px', borderRadius: '20px', border: '2px dashed #CBD5E1', background: '#F1F5F9', cursor: 'pointer', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s ease' },
  imagePlaceholder: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' },
  imageWrapper: { width: '100%', height: '100%', position: 'relative' },
  previewImg: { width: '100%', height: '100%', objectFit: 'cover' },
  imageOverlay: { position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: '0.3s', cursor: 'pointer' },
  row: { display: 'flex', gap: '12px', marginBottom: '16px' },
  formGroup: { marginBottom: '16px' },
  label: { display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '700', color: '#64748B' },
  input: { width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '15px', outline: 'none', background: '#F8FAFC', transition: '0.2s', boxSizing: 'border-box' },
  inputUnit: { position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '12px', fontWeight: 'bold', color: '#94A3B8' },
  inputWithIcon: { display: 'flex', alignItems: 'center', gap: '10px', padding: '0 16px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC' },
  inputHighlight: { border: '2px solid #3B82F6', borderRadius: '12px', padding: '0 16px', background: '#FFF' },
  transparentInput: { border: 'none', outline: 'none', width: '100%', height: '48px', fontSize: '15px', background: 'transparent' },
  selectInput: { width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '15px', background: '#F8FAFC', cursor: 'pointer', outline: 'none' },
  selectInputBare: { border: 'none', outline: 'none', width: '100%', height: '48px', fontSize: '15px', background: 'transparent', cursor: 'pointer' },
  checkboxCard: { display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', borderRadius: '16px', border: '1px solid', cursor: 'pointer', transition: 'all 0.2s' },
  checkbox: { width: '18px', height: '18px', marginTop: '3px', accentColor: '#3B82F6' },
  meatList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  meatRow: { display: 'flex', gap: '8px', alignItems: 'center' },
  deleteBtn: { background: '#FFF1F2', color: '#E11D48', border: 'none', padding: '10px', borderRadius: '10px', cursor: 'pointer', transition: '0.2s' },
  addMeatBtn: { background: '#F0FDF4', color: '#16A34A', border: 'none', padding: '8px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' },
  textBtn: { background: 'none', border: 'none', color: '#3B82F6', fontWeight: '800', fontSize: '12px', cursor: 'pointer' },
  textarea: { width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0', minHeight: '80px', outline: 'none', fontSize: '14px', resize: 'none', background: '#F8FAFC', boxSizing: 'border-box' },
  footer: { marginTop: '32px' },
  saveBtn: { width: '100%', padding: '18px', color: '#FFF', border: 'none', borderRadius: '20px', fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', transition: '0.3s', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' },
  closeBtn: { background: '#F1F5F9', border: 'none', padding: '8px', borderRadius: '50%', cursor: 'pointer', color: '#64748B', transition: '0.2s' },
  flexBetween: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }
};

export default AddMenuModal;