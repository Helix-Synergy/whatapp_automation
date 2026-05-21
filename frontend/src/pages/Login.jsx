import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { MessageCircle, Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const Login = () => {
  const { user, login } = useContext(AuthContext);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(formData.email, formData.password);
      toast.success('Welcome back!');
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fdfdfd] relative overflow-hidden p-4">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-100/50 rounded-full blur-[120px] animate-float"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-100/50 rounded-full blur-[120px] animate-float" style={{ animationDelay: '-3s' }}></div>
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-blue-50/50 rounded-full blur-[80px] animate-float" style={{ animationDelay: '-1.5s' }}></div>

      <div className="max-w-[440px] w-full relative z-10">
        <div className="glass-card bg-white/80 backdrop-blur-2xl border border-white shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] rounded-[40px] p-10 md:p-12 transition-all duration-500">
          <div className="flex flex-col items-center mb-10">
            <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[28px] flex items-center justify-center shadow-2xl shadow-emerald-200 mb-6 group hover:rotate-6 transition-transform duration-500">
              <MessageCircle className="text-white w-10 h-10" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight text-center">
              WaMeAuto Admin
            </h2>
            <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px] mt-3 text-center">
              Secure access to your professional dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Email Address</label>
              <div className="relative group">
                <input
                  type="email"
                  required
                  className="input-field pl-12"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-emerald-500 transition-colors">
                  <Mail size={18} />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Password</label>
              <div className="relative group">
                <input
                  type="password"
                  required
                  className="input-field pl-12"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-emerald-500 transition-colors">
                  <Lock size={18} />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full btn-primary py-4 rounded-2xl flex items-center justify-center space-x-2 group ${loading ? 'opacity-50 grayscale cursor-not-allowed shadow-none' : ''}`}
            >
              <span className="text-sm font-black uppercase tracking-widest">
                {loading ? 'Authenticating...' : 'Sign In Now'}
              </span>
              {!loading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>
          
          <div className="mt-10 pt-8 border-t border-slate-50 text-center">
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">
              Restricted Access &bull; Authorized Personnel Only
            </p>
          </div>
        </div>
        
        <p className="text-center mt-12 text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
          &copy; 2026 WaMeAuto &bull; Intelligent Messaging
        </p>
      </div>
    </div>
  );
};

export default Login;
