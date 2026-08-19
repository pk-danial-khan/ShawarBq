import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/config';
import { doc, getDoc } from 'firebase/firestore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors = { email: false, password: false };
    let hasError = false;

    if (!email.trim()) {
      newErrors.email = true;
      hasError = true;
    }
    if (!password) {
      newErrors.password = true;
      hasError = true;
    }

    setErrors(newErrors);

    if (hasError) {
      setError('Please fill out all required fields.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const docSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!docSnap.exists() || docSnap.data().isAdmin !== true) {
        setError('Not authorized for admin access.');
        await auth.signOut();
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#171717] px-4">
      <div className="bg-[#262626] p-8 rounded-xl shadow-lg border border-neutral-800 w-full max-w-md">
        <h1 className="text-2xl font-bold text-center text-white mb-6 uppercase tracking-widest" style={{ fontFamily: 'Bebas Neue, sans-serif' }}>
          Shawar<span className="text-amber-500">BQ</span> Admin
        </h1>
        
        {error && (
          <div className="bg-red-900/30 text-red-400 p-3 rounded mb-4 text-sm border border-red-900/50">
            {error}
          </div>
        )}
        
        <form onSubmit={handleLogin} className="space-y-4" noValidate>
          <div>
            <label className={`block text-sm font-medium mb-1 ${errors.email ? 'text-red-500' : 'text-neutral-300'}`}>Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => { setEmail(e.target.value); if(errors.email) setErrors({...errors, email: false}); setError(''); }} 
              placeholder={errors.email ? "Email is required" : ""}
              className={`w-full p-2.5 bg-[#171717] border text-white rounded-lg focus:ring-2 outline-none transition-colors ${
                errors.email 
                ? 'border-red-500 focus:ring-red-500 focus:border-red-500 placeholder-red-500/50' 
                : 'border-neutral-700 focus:ring-amber-500 focus:border-amber-500'
              }`} 
            />
          </div>
          <div>
            <label className={`block text-sm font-medium mb-1 ${errors.password ? 'text-red-500' : 'text-neutral-300'}`}>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => { setPassword(e.target.value); if(errors.password) setErrors({...errors, password: false}); setError(''); }} 
              placeholder={errors.password ? "Password is required" : ""}
              className={`w-full p-2.5 bg-[#171717] border text-white rounded-lg focus:ring-2 outline-none transition-colors ${
                errors.password 
                ? 'border-red-500 focus:ring-red-500 focus:border-red-500 placeholder-red-500/50' 
                : 'border-neutral-700 focus:ring-amber-500 focus:border-amber-500'
              }`} 
            />
          </div>
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full mt-2 bg-amber-500 text-neutral-900 p-2.5 rounded-lg font-bold hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
