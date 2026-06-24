import React, { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { X, Save } from 'lucide-react';

const AddMeatModal = ({ isOpen, onClose, editData }) => {
  const [meatName, setMeatName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editData) {
      setMeatName(editData.name);
    } else {
      setMeatName('');
    }
  }, [editData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!meatName.trim()) return;

    setIsSubmitting(true);
    try {
      if (editData) {
        // กรณีแก้ไข
        await updateDoc(doc(db, "meats", editData.id), {
          name: meatName,
          updatedAt: serverTimestamp()
        });
      } else {
        // กรณีเพิ่มใหม่
        await addDoc(collection(db, "meats"), {
          name: meatName,
          inStock: true,
          createdAt: serverTimestamp()
        });
      }
      setMeatName('');
      onClose();
    } catch (error) {
      console.error("Error saving meat:", error);
      alert("เกิดข้อผิดพลาดในการบันทึก");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>{editData ? 'แก้ไขวัตถุดิบ' : 'เพิ่มวัตถุดิบใหม่'}</h3>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>ชื่อวัตถุดิบ (เช่น เนื้อ, ไก่, หมู)</label>
            <input 
              autoFocus
              style={styles.input}
              value={meatName}
              onChange={(e) => setMeatName(e.target.value)}
              placeholder="กรอกชื่อวัตถุดิบ..."
              disabled={isSubmitting}
            />
          </div>

          <button type="submit" style={styles.submitBtn} disabled={isSubmitting}>
            <Save size={18} />
            {isSubmitting ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10000 },
  modal: { background: '#FFF', padding: '24px', borderRadius: '20px', width: '90%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  closeBtn: { border: 'none', background: 'none', cursor: 'pointer', color: '#64748B' },
  form: { display: 'flex', flexDirection: 'column', gap: '16px' },
  label: { fontSize: '14px', fontWeight: '700', color: '#475569', marginBottom: '8px', display: 'block' },
  input: { padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '16px', outline: 'none' },
  submitBtn: { padding: '12px', borderRadius: '12px', border: 'none', background: '#0F172A', color: '#FFF', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }
};

export default AddMeatModal;