import { useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Search, Download, Filter } from 'lucide-react';

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const isTestMode = localStorage.getItem('astroweb_test_mode') === 'true';

        if (isTestMode) {
            // Generate more mock data for the history page
            const mockData = Array.from({ length: 15 }).map((_, i) => ({
                id: `ORD-${1000 + i}`,
                description: i % 3 === 0 ? 'Renovação Mensal' : 'Venda Bot AstroCart',
                amount: i % 3 === 0 ? 50.00 : 150.00,
                status: 'completed',
                date: { seconds: (Date.now() - (i * 86400000 * 2)) / 1000 }, // Every 2 days
                paymentMethod: i % 2 === 0 ? 'PIX' : 'Cartão de Crédito'
            }));
            setTransactions(mockData);
            setLoading(false);
            return;
        }

        const fetchTransactions = async (userId) => {
            try {
                const q = query(
                    collection(db, "profits"),
                    where("userId", "==", userId)
                    // Note: compound queries might require an index in Firebase
                    // , orderBy("date", "desc") 
                );
                const querySnapshot = await getDocs(q);

                const data = [];
                querySnapshot.forEach((doc) => {
                    data.push({ id: doc.id, ...doc.data() });
                });

                // Sort client-side if index is missing
                data.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));

                setTransactions(data);
            } catch (error) {
                console.error("Error fetching transactions:", error);
            } finally {
                setLoading(false);
            }
        };

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                fetchTransactions(currentUser.uid);
            } else {
                // Handle redirect if needed, or rely on Layout
            }
        });

        return () => unsubscribe();
    }, []);

    const filteredTransactions = transactions.filter(t =>
        t.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatDate = (seconds) => {
        if (!seconds) return '-';
        return new Date(seconds * 1000).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="fade-in">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Histórico de Transações</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                        Gerencie todas as suas vendas e entradas.
                    </p>
                </div>
                <button style={{ width: 'auto', display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <Download size={18} />
                    <span>Exportar CSV</span>
                </button>
            </div>

            {/* Filters Bar */}
            <div className="glass-panel p-6 mb-8 flex gap-4 items-center">
                <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                    <input
                        type="text"
                        placeholder="Buscar por ID ou descrição..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ margin: 0, paddingLeft: '2.5rem' }}
                    />
                </div>
                <button style={{ width: 'auto', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)' }}>
                    <Filter size={18} />
                </button>
            </div>

            {/* Table */}
            <div className="glass-panel" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
                                <th style={{ padding: '1rem', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 500 }}>ID</th>
                                <th style={{ padding: '1rem', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 500 }}>Descrição</th>
                                <th style={{ padding: '1rem', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 500 }}>Data</th>
                                <th style={{ padding: '1rem', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 500 }}>Método</th>
                                <th style={{ padding: '1rem', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 500 }}>Status</th>
                                <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--text-secondary)', fontWeight: 500 }}>Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                        Carregando...
                                    </td>
                                </tr>
                            ) : filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                        Nenhuma transação encontrada.
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t) => (
                                    <tr key={t.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }} className="hover:bg-slate-800/50">
                                        <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--accent-color)' }}>{t.id.substring(0, 8)}...</td>
                                        <td style={{ padding: '1rem' }}>{t.description || 'Venda sem descrição'}</td>
                                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{formatDate(t.date?.seconds)}</td>
                                        <td style={{ padding: '1rem' }}>{t.paymentMethod || 'PIX'}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{
                                                padding: '4px 8px',
                                                borderRadius: '4px',
                                                background: 'rgba(74, 222, 128, 0.1)',
                                                color: '#4ade80',
                                                fontSize: '0.75rem',
                                                fontWeight: 600
                                            }}>
                                                CONCLUÍDO
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 'bold' }}>
                                            R$ {parseFloat(t.amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Transactions;
