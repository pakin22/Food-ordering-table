import React, { useState, useEffect } from 'react';
import { db } from '../firebaseConfig';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { 
  History, 
  User, 
  Clock, 
  Activity,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

const AuditLogViewer = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "logs"), orderBy("timestamp", "desc"), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const getActionColor = (action) => {
    if (action?.includes('DELETE') || action?.includes('CANCEL')) return '#E53E3E';
    if (action?.includes('UPDATE') || action?.includes('EDIT')) return '#3182CE';
    return '#38A169';
  };

  return (
    <div style={logStyles.container}>
      <div style={logStyles.header}>
        <div style={logStyles.titleGroup}>
          <History size={24} color="#2D3748" />
          <h2 style={logStyles.title}>บันทึกกิจกรรมในระบบ (Audit Logs)</h2>
        </div>
        <div style={logStyles.badge}>ความปลอดภัยสูงสุด</div>
      </div>

      <div style={logStyles.tableWrapper}>
        <table style={logStyles.table}>
          <thead>
            <tr style={logStyles.thead}>
              <th style={logStyles.th}>วัน-เวลา</th>
              <th style={logStyles.th}>ผู้ดำเนินการ</th>
              <th style={logStyles.th}>กิจกรรม</th>
              <th style={logStyles.th}>รายละเอียด</th>
            </tr>
          </thead>
          <tbody>
            {logs.length > 0 ? logs.map((log) => (
              <tr key={log.id} style={logStyles.tr}>
                <td style={logStyles.td}>
                  <div style={logStyles.timeCell}>
                    <Clock size={14} color="#A0AEC0" />
                    {log.timestamp?.toDate().toLocaleString('th-TH')}
                  </div>
                </td>
                <td style={logStyles.td}>
                  <div style={logStyles.userCell}>
                    <div style={logStyles.avatar}>{log.userName?.charAt(0) || 'S'}</div>
                    {log.userName || 'System'}
                  </div>
                </td>
                <td style={logStyles.td}>
                  <span style={{ 
                    ...logStyles.actionTag, 
                    color: getActionColor(log.action),
                    background: `${getActionColor(log.action)}15`
                  }}>
                    {log.action}
                  </span>
                </td>
                <td style={logStyles.td}>
                  <span style={logStyles.detailText}>{log.details}</span>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan="4" style={logStyles.empty}>ไม่พบประวัติการใช้งานในขณะนี้</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const logStyles = {
  container: { animation: 'fadeIn 0.3s ease-in' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  titleGroup: { display: 'flex', alignItems: 'center', gap: '12px' },
  title: { margin: 0, fontSize: '20px', fontWeight: '800', color: '#1A202C' },
  badge: { background: '#F0FFF4', color: '#38A169', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700' },
  tableWrapper: { background: '#FFF', borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  thead: { background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' },
  th: { padding: '16px', fontSize: '13px', fontWeight: '700', color: '#718096', textTransform: 'uppercase' },
  tr: { borderBottom: '1px solid #F1F5F9', transition: 'background 0.2s' },
  td: { padding: '16px', verticalAlign: 'middle' },
  timeCell: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#4A5568' },
  userCell: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: '600' },
  avatar: { width: '28px', height: '28px', background: '#EDF2F7', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '12px', color: '#4A5568' },
  actionTag: { padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' },
  detailText: { fontSize: '13px', color: '#718096' },
  empty: { padding: '60px', textAlign: 'center', color: '#A0AEC0' }
};

export default AuditLogViewer;