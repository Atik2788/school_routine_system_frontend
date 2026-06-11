import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, User, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

const Login = () => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Ensure the URL matches your backend configuration
      const response = await axios.post('http://localhost:5000/api/login', {
        userId,
        password
      });

      if (response.data.success) {
        // Saving user info to localStorage for ProtectedRoute
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        // Redirecting to Dashboard
        navigate('/'); 
        window.location.reload(); 
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed! Please check your ID and Password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-[#0f172a]">
      <div className="w-full max-w-md bg-[#1e293b] rounded-2xl p-8 shadow-2xl border border-slate-700 transition-all">
        
        {/* Header Section */}
        <div className="text-center mb-10">
          <div className="inline-flex p-4 bg-indigo-600 rounded-2xl mb-4 shadow-lg shadow-indigo-500/20">
            <LogIn className="text-white" size={32} />
          </div>
          <h2 className="text-3xl font-bold text-white block">Routine System</h2>
          <p className="text-slate-400 mt-2 font-medium">Sign in to your account</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-500 text-sm animate-pulse">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          {/* User ID Input */}
          <div className="text-left">
            <label className="text-slate-300 text-sm font-semibold block mb-2 ml-1">User ID</label>
            <div className="relative group">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input 
                type="text" 
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                style={{ backgroundColor: '#0f172a' }}
                className="w-full border border-slate-700 text-white pl-10 pr-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="Enter your ID"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="text-left">
            <label className="text-slate-300 text-sm font-semibold block mb-2 ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ backgroundColor: '#0f172a' }}
                className="w-full border border-slate-700 text-white pl-10 pr-12 py-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="••••••••"
                required
              />
              {/* Show/Hide Toggle */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors focus:outline-none"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Authenticating...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;