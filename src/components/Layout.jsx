import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { LayoutDashboard, Receipt, Settings, LogOut } from 'lucide-react';
import { auth } from '../firebase';

const Layout = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [loading, setLoading] = useState(true);

    const menuItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: Receipt, label: 'Transações', path: '/transactions' },
        { icon: Settings, label: 'Configurações', path: '/settings' },
    ];

    useEffect(() => {
        const isTestMode = localStorage.getItem('astroweb_test_mode') === 'true';

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user && !isTestMode) {
                navigate('/');
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [navigate]);

    const handleLogout = async () => {
        if (localStorage.getItem('astroweb_test_mode') === 'true') {
            localStorage.removeItem('astroweb_test_mode');
        } else {
            await signOut(auth);
        }
        navigate('/');
    };

    if (loading) return (
        <div style={{
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#05040a',
            color: 'var(--text-secondary)'
        }}>
            Carregando...
        </div>
    );

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#05040a' }}>
            {/* Sidebar Merged */}
            <div className="glass-sidebar" style={{
                width: '250px',
                height: '100vh',
                position: 'fixed',
                left: 0,
                top: 0,
                display: 'flex',
                flexDirection: 'column',
                padding: '2rem',
                borderRight: '1px solid var(--border-color)',
                zIndex: 10,
                background: 'rgba(13, 12, 24, 0.7)',
                backdropFilter: 'blur(10px)'
            }}>
                <div className="mb-8 flex items-center gap-3">
                    <div style={{
                        width: '32px',
                        height: '32px',
                        background: 'var(--accent-color)',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        color: '#fff'
                    }}>A</div>
                    <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0, color: '#fff' }}>AstroWeb</h1>
                </div>

                <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {menuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <button
                                key={item.path}
                                onClick={() => navigate(item.path)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px',
                                    background: isActive ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                                    color: isActive ? 'var(--accent-color)' : 'var(--text-secondary)',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'all 0.2s',
                                    width: '100%'
                                }}
                            >
                                <item.icon size={20} />
                                <span style={{ fontWeight: 500 }}>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                <button
                    onClick={handleLogout}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px',
                        background: 'rgba(239, 68, 68, 0.1)',
                        color: '#fca5a5',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        marginTop: 'auto'
                    }}
                >
                    <LogOut size={20} />
                    <span>Sair</span>
                </button>
            </div>

            {/* Main Content */}
            <main style={{
                marginLeft: '250px',
                padding: '2rem',
                width: 'calc(100% - 250px)',
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {children}
            </main>
        </div>
    );
};

export default Layout;
