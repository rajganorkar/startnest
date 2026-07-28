import React, { useState } from 'react';
import { Sparkles, ArrowRight, User } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || "/api";

interface AuthProps {
  setToken: (token: string) => void;
}

export default function Auth({ setToken }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [founderName, setFounderName] = useState("");
  const [startupName, setStartupName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isLogin ? "/auth/login" : "/auth/register";
    const body = isLogin 
      ? { email, password }
      : { email, password, founderName, startupName };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }
      
      localStorage.setItem("token", data.token);
      setToken(data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '20px' }}>
      <div className="glass-panel" style={{ maxWidth: '400px', width: '100%', padding: '40px', borderRadius: '24px', position: 'relative', overflow: 'hidden' }}>
        
        {/* Glow Effects */}
        <div className="glow" style={{ top: '-50px', left: '-50px', background: 'rgba(99, 102, 241, 0.3)' }}></div>
        <div className="glow" style={{ bottom: '-50px', right: '-50px', background: 'rgba(168, 85, 247, 0.3)' }}></div>

        <div style={{ textAlign: 'center', marginBottom: '30px', position: 'relative', zIndex: 1 }}>
          <div className="icon-container primary" style={{ margin: '0 auto 16px auto', width: '56px', height: '56px' }}>
            <Sparkles size={28} className="icon" />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
            {isLogin ? "Welcome Back to StartNest" : "Join StartNest"}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            {isLogin ? "Enter your credentials to access your workspace." : "Create an account to start your journey."}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {!isLogin && (
            <>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>Founder Name</label>
                <input 
                  type="text" 
                  value={founderName}
                  onChange={(e) => setFounderName(e.target.value)}
                  className="search-input" 
                  placeholder="Jayaty"
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>Startup Name</label>
                <input 
                  type="text" 
                  value={startupName}
                  onChange={(e) => setStartupName(e.target.value)}
                  className="search-input" 
                  placeholder="My Awesome Startup"
                  required
                  style={{ width: '100%' }}
                />
              </div>
            </>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="search-input" 
              placeholder="founder@startup.com"
              required
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="search-input" 
              placeholder="••••••••"
              required
              style={{ width: '100%' }}
            />
          </div>

          {error && <div style={{ color: '#ef4444', fontSize: '13px', textAlign: 'center', marginTop: '4px' }}>{error}</div>}

          <button type="submit" className="primary-button" style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }} disabled={loading}>
            <span>{loading ? "Please wait..." : (isLogin ? "Sign In" : "Create Account")}</span>
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', position: 'relative', zIndex: 1 }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button 
              onClick={() => { setIsLogin(!isLogin); setError(""); }}
              style={{ background: 'none', border: 'none', color: 'var(--primary-light)', fontWeight: 'bold', cursor: 'pointer', padding: 0 }}
            >
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
