import React, { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { collection, query, where, orderBy, limit, getDocs, startAfter } from 'firebase/firestore';
import { 
  FileText, Calendar, Clock, Hash, 
  ChevronRight, Search, Filter, Download 
} from 'lucide-react';
import { format } from 'date-fns';

function OrderLedger({ styles }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const fetchLedger = async (isNextPage = false) => {
    if (loading) return;
    setLoading(true);
    
    try {
      const start = new Date(selectedDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(selectedDate);
      end.setHours(23, 59, 59, 999);

      let q = query(
        collection(db, "orders"),
        where("createdAt", ">=", start),
        where("createdAt", "<=", end),
        orderBy("createdAt", "desc"),
        limit(15) // ดึงทีละน้อยเพื่อความเร็ว (15 รายการ)
      );

      if (isNextPage && lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const snapshot = await getDocs(q);
      const fetchedData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      if (isNextPage) {
        setLogs(prev => [...prev, ...fetchedData]);
      } else {
        setLogs(fetchedData);
      }

      setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 15);
    } catch (error) {
      console.error("Ledger Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLastDoc(null);
    fetchLedger();
  }, [selectedDate]);

  return (
    <div style={styles.fadeIn}>
      {/* Control Panel */}
      <div style={ledgerStyles.controlPanel}>
        <div style={ledgerStyles.searchBox}>
          <Calendar size={18} color="#2563EB" />
          <input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)}
            style={ledgerStyles.dateInput}
          />
        </div>
        <div style={ledgerStyles.helperText}>
          <Filter size={14} /> กรองข้อมูลตามวันทีสร้างออเดอร์
        </div>
      </div>

      {/* Ledger Table */}
      <div style={ledgerStyles.tableWrapper}>
        <table style={ledgerStyles.mainTable}>
          <thead>
            <tr style={ledgerStyles.headerRow}>
              <th style={ledgerStyles.th}>Timestamp</th>
              <th style={ledgerStyles.th}>Table</th>
              <th style={ledgerStyles.th}>Document ID</th>
              <th style={ledgerStyles.th}>Total Amount</th>
              <th style={ledgerStyles.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((item) => (
              <tr key={item.id} style={ledgerStyles.row}>
                <td style={ledgerStyles.td}>
                  <div style={ledgerStyles.timeItem}>
                    <Clock size={14} color="#94A3B8" />
                    {item.createdAt?.toDate().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>
                <td style={ledgerStyles.td}>
                  <span style={ledgerStyles.tableNo}>โต๊ะ {item.tableNumber}</span>
                </td>
                <td style={ledgerStyles.td}>
                  <code style={ledgerStyles.docId}>{item.id}</code>
                </td>
                <td style={ledgerStyles.td}>
                  <strong style={{ color: '#1E293B' }}>฿{item.totalPrice?.toLocaleString()}</strong>
                </td>
                <td style={ledgerStyles.td}>
                  <div style={{
                    ...ledgerStyles.badge,
                    background: item.status === 'completed' ? '#DCFCE7' : '#FEF3C7',
                    color: item.status === 'completed' ? '#166534' : '#92400E'
                  }}>
                    {item.status === 'completed' ? 'Success' : 'Pending'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && logs.length === 0 && (
          <div style={ledgerStyles.emptyBox}>
            <FileText size={48} color="#E2E8F0" />
            <p>ไม่พบรายการสั่งซื้อในวันที่เลือก</p>
          </div>
        )}

        {hasMore && (
          <button 
            onClick={() => fetchLedger(true)} 
            style={ledgerStyles.loadMoreBtn}
            disabled={loading}
          >
            {loading ? 'กำลังประมวลผล...' : 'โหลดข้อมูลเพิ่ม'}
          </button>
        )}
      </div>
    </div>
  );
}

const ledgerStyles = {
  controlPanel: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '25px', padding: '10px 0' },
  searchBox: { display: 'flex', alignItems: 'center', gap: '12px', background: '#FFF', padding: '10px 18px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
  dateInput: { border: 'none', outline: 'none', fontSize: '15px', fontWeight: '700', color: '#1E293B', cursor: 'pointer' },
  helperText: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#94A3B8' },
  tableWrapper: { background: '#FFF', borderRadius: '20px', overflow: 'hidden' },
  mainTable: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  headerRow: { background: '#F8FAFC', borderBottom: '1px solid #F1F5F9' },
  th: { padding: '18px 20px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' },
  row: { borderBottom: '1px solid #F8FAFC', transition: 'all 0.2s hover', cursor: 'default' },
  td: { padding: '16px 20px', fontSize: '14px', color: '#475569' },
  timeItem: { display: 'flex', alignItems: 'center', gap: '8px' },
  tableNo: { fontWeight: '800', color: '#2563EB' },
  docId: { background: '#F1F5F9', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontFamily: 'monospace', color: '#64748B' },
  badge: { display: 'inline-block', padding: '4px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: '800' },
  loadMoreBtn: { width: '100%', padding: '16px', background: '#FFF', border: 'none', borderTop: '1px solid #F1F5F9', color: '#2563EB', fontWeight: '700', cursor: 'pointer', transition: '0.2s' },
  emptyBox: { textAlign: 'center', padding: '60px 0', color: '#94A3B8' }
};

export default OrderLedger;