import { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Mail } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isRegistering, setIsRegistering] = useState(false); // Toggle state
    const navigate = useNavigate();

    const handleAuth = async (e) => {
        e.preventDefault();
        setError('');
        try {
            if (isRegistering) {
                // Registro
                await createUserWithEmailAndPassword(auth, email, password);
            } else {
                // Login
                await signInWithEmailAndPassword(auth, email, password);
            }
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            if (err.code === 'auth/email-already-in-use') {
                setError('Este e-mail já está cadastrado.');
            } else if (err.code === 'auth/weak-password') {
                setError('A senha deve ter pelo menos 6 caracteres.');
            } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
                setError('E-mail ou senha incorretos.');
            } else {
                setError('Falha na autenticação. Tente novamente.');
            }
        }
    };

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at top right, #2e1065 0%, #05040a 100%)'
        }}>
            <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
                <div className="text-center mb-8">
                    <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>AstroWeb</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        {isRegistering ? 'Crie sua conta' : 'Acesse seus lucros'}
                    </p>
                </div>

                {error && (
                    <div style={{
                        background: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.5)',
                        color: '#fca5a5',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        marginBottom: '1rem',
                        fontSize: '0.875rem'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleAuth}>
                    <div style={{ position: 'relative', marginBottom: '1rem' }}>
                        <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={{ paddingLeft: '2.5rem', margin: 0 }}
                            required
                        />
                    </div>
                    <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
                        <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                        <input
                            type="password"
                            placeholder="Senha"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{ paddingLeft: '2.5rem', margin: 0 }}
                            required
                        />
                    </div>
                    <button type="submit">
                        {isRegistering ? 'Criar Conta' : 'Entrar'}
                    </button>

                    <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                            {isRegistering ? 'Já tem uma conta?' : 'Não tem uma conta?'}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsRegistering(!isRegistering);
                                    setError('');
                                }}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--accent-color)',
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    marginLeft: '0.5rem',
                                    fontSize: '0.9rem',
                                    padding: 0,
                                    width: 'auto',
                                    display: 'inline'
                                }}
                            >
                                {isRegistering ? 'Fazer Login' : 'Cadastre-se'}
                            </button>
                        </p>
                    </div>

                    {!isRegistering && (
                        <>
                            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>ou</span>
                                <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }}></div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    localStorage.setItem('astroweb_test_mode', 'true');
                                    navigate('/dashboard');
                                }}
                                style={{
                                    marginTop: '1rem',
                                    background: 'transparent',
                                    border: '1px solid var(--accent-color)',
                                    color: 'var(--accent-color)'
                                }}
                            >
                                Entrar como Teste (Offline)
                            </button>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
};

export default Login;
