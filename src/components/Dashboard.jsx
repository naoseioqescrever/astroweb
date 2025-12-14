import { useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { DollarSign, TrendingUp, Calendar, CreditCard } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const Dashboard = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [allProfits, setAllProfits] = useState([]);
    const [filteredProfits, setFilteredProfits] = useState([]);
    const [totalProfit, setTotalProfit] = useState(0);
    const [timeRange, setTimeRange] = useState('all'); // 'day', 'month', 'year', 'all'
    const navigate = useNavigate();

    useEffect(() => {
        const isTestMode = localStorage.getItem('astroweb_test_mode') === 'true';

        if (isTestMode) {
            setUser({ email: 'teste@exemplo.com', uid: 'test-user' });
            // Mock data spanning different times
            const mockData = [
                { id: '1', description: 'Venda Bot AstroCart', amount: 150.00, date: { seconds: Date.now() / 1000 } }, // Today
                { id: '2', description: 'Venda Bot AstroCart', amount: 150.00, date: { seconds: (Date.now() - 3600000) / 1000 } }, // 1 hour ago
                { id: '3', description: 'Venda Bot AstroCart', amount: 150.00, date: { seconds: (Date.now() - 86400000) / 1000 } }, // Yesterday
                { id: '4', description: 'Renovação Mensal', amount: 50.00, date: { seconds: (Date.now() - 172800000) / 1000 } }, // 2 days ago
                { id: '5', description: 'Venda Bot AstroCart', amount: 150.00, date: { seconds: (Date.now() - 2592000000) / 1000 } }, // ~30 days ago
                { id: '6', description: 'Venda Bot AstroCart', amount: 150.00, date: { seconds: (Date.now() - 31536000000) / 1000 } }, // ~1 year ago
            ];
            setAllProfits(mockData);
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                fetchProfits(currentUser.uid);
            } else {
                navigate('/');
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [navigate]);

    // Filter Logic
    useEffect(() => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

        let filtered = [];

        switch (timeRange) {
            case 'day':
                filtered = allProfits.filter(p => (p.date.seconds * 1000) >= startOfDay);
                break;
            case 'month':
                filtered = allProfits.filter(p => (p.date.seconds * 1000) >= startOfMonth);
                break;
            case 'year':
                filtered = allProfits.filter(p => (p.date.seconds * 1000) >= startOfYear);
                break;
            default:
                filtered = allProfits;
        }

        // Sort by date descending for list
        filtered.sort((a, b) => b.date.seconds - a.date.seconds);

        setFilteredProfits(filtered);

        const total = filtered.reduce((sum, p) => sum + p.amount, 0);
        setTotalProfit(total);

    }, [timeRange, allProfits]);

    const fetchProfits = async (userId) => {
        try {
            const q = query(collection(db, "profits"), where("userId", "==", userId));
            const querySnapshot = await getDocs(q);

            const profitData = [];

            querySnapshot.forEach((doc) => {
                const data = doc.data();
                const amount = parseFloat(data.amount || 0);
                profitData.push({ id: doc.id, ...data, amount });
            });

            setAllProfits(profitData);
        } catch (error) {
            console.error("Error fetching profits:", error);
        }
    };

    // Prepare data for Chart - Sort ascending by date for the graph
    const chartData = [...filteredProfits]
        .sort((a, b) => a.date.seconds - b.date.seconds)
        .map((p) => ({
            name: new Date(p.date.seconds * 1000).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }),
            amount: p.amount
        }));

    if (loading) return <div className="text-center" style={{ marginTop: '20vh' }}>Carregando...</div>;

    return (
        <div className="fade-in">
            {/* Header */}
            <header className="flex justify-between items-center mb-8 glass-panel p-6">
                <div>
                    <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Painel de Controle</h1>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        Bem-vindo, {user?.email}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(10, 5, 16, 0.5)', padding: '4px', borderRadius: '8px' }}>
                    {['day', 'month', 'year', 'all'].map((range) => (
                        <button
                            key={range}
                            onClick={() => setTimeRange(range)}
                            style={{
                                background: timeRange === range ? 'var(--accent-color)' : 'transparent',
                                color: timeRange === range ? '#fff' : 'var(--text-secondary)',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                fontSize: '0.875rem',
                                width: 'auto',
                                border: 'none',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            {range === 'day' ? 'Hoje' : range === 'month' ? 'Mês' : range === 'year' ? 'Ano' : 'Geral'}
                        </button>
                    ))}
                </div>
            </header>

            {/* Stats Cards */}
            <div className="grid gap-4 mb-8" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 style={{ margin: 0, color: 'var(--text-secondary)' }}>Lucro ({timeRange === 'day' ? 'Hoje' : timeRange === 'month' ? 'Mensal' : timeRange === 'year' ? 'Anual' : 'Total'})</h3>
                        <div style={{ padding: '8px', background: 'rgba(139, 92, 246, 0.2)', borderRadius: '8px' }}>
                            <DollarSign size={24} color="var(--accent-color)" />
                        </div>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                        R$ {totalProfit.toFixed(2)}
                    </div>
                </div>

                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 style={{ margin: 0, color: 'var(--text-secondary)' }}>Vendas</h3>
                        <div style={{ padding: '8px', background: 'rgba(168, 85, 247, 0.2)', borderRadius: '8px' }}>
                            <CreditCard size={24} color="#a855f7" />
                        </div>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                        {filteredProfits.length}
                    </div>
                </div>

                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 style={{ margin: 0, color: 'var(--text-secondary)' }}>Ticket Médio</h3>
                        <div style={{ padding: '8px', background: 'rgba(236, 72, 153, 0.2)', borderRadius: '8px' }}>
                            <Calendar size={24} color="#ec4899" />
                        </div>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                        R$ {filteredProfits.length > 0 ? (totalProfit / filteredProfits.length).toFixed(2) : '0.00'}
                    </div>
                </div>
            </div>

            {/* Chart Section */}
            <div className="glass-panel p-6 mb-8">
                <h2 className="mb-6" style={{ fontSize: '1.25rem' }}>Desempenho de Vendas</h2>
                <div style={{ width: '100%', height: 350 }}>
                    <ResponsiveContainer>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis
                                dataKey="name"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#94a3b8', fontSize: 12 }}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#94a3b8', fontSize: 12 }}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f0a18',
                                    border: '1px solid rgba(139, 92, 246, 0.2)',
                                    borderRadius: '8px',
                                    color: '#f8fafc'
                                }}
                                cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="amount"
                                stroke="#8b5cf6"
                                fillOpacity={1}
                                fill="url(#colorAmount)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recent Transactions List */}
            <div className="glass-panel p-6">
                <h2 className="mb-4" style={{ fontSize: '1.25rem' }}>Histórico Recente</h2>
                {filteredProfits.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>
                        Nenhum registro encontrado neste período.
                    </p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {filteredProfits.slice(0, 10).map((profit) => (
                            <div key={profit.id} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '1rem',
                                background: 'rgba(255,255,255,0.03)',
                                borderRadius: '8px',
                                borderLeft: '3px solid var(--accent-color)'
                            }}>
                                <div>
                                    <div style={{ fontWeight: 500 }}>{profit.description || 'Venda Bot AstroCart'}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        {profit.date ? new Date(profit.date.seconds * 1000).toLocaleDateString() : 'Data desconhecida'}
                                    </div>
                                </div>
                                <div style={{ color: '#4ade80', fontWeight: 'bold' }}>
                                    + R$ {profit.amount.toFixed(2)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
