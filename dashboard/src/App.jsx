import React, { useState, useEffect } from 'react';
import { 
  Shield, LayoutDashboard, Database, Settings, LogOut, 
  Cpu, HardDrive, Activity, RefreshCw, Zap, Globe, Layers, Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import JobCreator from './components/JobCreator';
import JobTable from './components/JobTable';
import CoreConfig from './components/CoreConfig';
import HolographicLogs from './components/HolographicLogs';
import DashboardHome from './components/DashboardHome';
import PersonnelControl from './components/PersonnelControl';
import SpatialAssetManager from './components/SpatialAssetManager';
import APIKeyManager from './components/APIKeyManager';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <motion.div 
    whileHover={{ x: 4 }}
    whileTap={{ scale: 0.98 }}
    className={`nav-item ${active ? 'active' : ''}`}
    onClick={onClick}
  >
    <Icon size={20} className={active ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]' : ''} />
    <span className="font-semibold text-[13px] tracking-wide">{label}</span>
  </motion.div>
);

// StatCard is now used within DashboardHome or for small indicators
const StatIndicator = ({ label, value, icon: Icon, color }) => (
  <div className="flex items-center gap-3 glass-panel px-4 py-2 border-white/5">
    <Icon size={14} className={color} />
    <div className="flex flex-col">
       <span className="text-xs font-black text-white leading-none">{value}</span>
       <span className="text-[8px] text-text-secondary uppercase font-bold tracking-widest">{label}</span>
    </div>
  </div>
);

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('Admin');
  const [stats, setStats] = useState({ total: 0, active: 0, completed: 0 });
  const [refreshJobs, setRefreshJobs] = useState(0);
  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) setIsLoggedIn(true);
    
    if (isLoggedIn) {
      fetchStats();
      const interval = setInterval(fetchStats, 10000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn]);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (err) {
      console.error('Stats fetch error:', err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const user = e.target.username.value;
    const pass = e.target.password.value;
    
    try {
      const formData = new FormData();
      formData.append('username', user);
      formData.append('password', pass);
      
      const response = await axios.post(`${API_BASE}/token`, formData);
      localStorage.setItem('token', response.data.access_token);
      setIsLoggedIn(true);
      setUsername(user);
    } catch (err) {
      alert('Authentication Failed. Please check your credentials.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #07080f 0%, #0b0d18 50%, #080a12 100%)' }}>

        {/* ── Animated Background Orbs ──────────────────────────────── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-[20%] -left-[10%] w-[55%] h-[55%] rounded-full"
            style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)', filter: 'blur(80px)' }}
          />
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] rounded-full"
            style={{ background: 'radial-gradient(circle, #34d399 0%, transparent 70%)', filter: 'blur(80px)' }}
          />
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.08, 0.15, 0.08] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 4 }}
            className="absolute top-[40%] left-[60%] w-[30%] h-[30%] rounded-full"
            style={{ background: 'radial-gradient(circle, #a78bfa 0%, transparent 70%)', filter: 'blur(60px)' }}
          />
          {/* Grid overlay */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        </div>

        {/* ── Login Card ─────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[900px] flex rounded-[32px] overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)]"
          style={{ border: '1px solid rgba(255,255,255,0.08)' }}
        >

          {/* Left Panel — Branding */}
          <div className="hidden lg:flex flex-col justify-between w-[45%] p-12 relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, rgba(99,102,241,0.15) 0%, rgba(10,11,20,0.9) 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
          >
            {/* Decorative ring */}
            <div className="absolute -right-20 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-indigo-500/10 flex items-center justify-center">
              <div className="w-48 h-48 rounded-full border border-indigo-500/15" />
            </div>

            {/* Logo */}
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                <Shield size={20} className="text-indigo-400" />
              </div>
              <div>
                <p className="text-white font-bold text-lg leading-none">Spatial OS</p>
                <p className="text-indigo-400/70 text-[10px] font-semibold tracking-widest uppercase">Environment v2</p>
              </div>
            </div>

            {/* Center copy */}
            <div className="relative z-10 space-y-6">
              {/* Live metric pills */}
              <div className="space-y-3">
                {[
                  { label: 'AR Core Engine', status: 'Operational', color: '#34d399' },
                  { label: 'Neural Pipeline', status: 'Online', color: '#818cf8' },
                  { label: 'Voice Synthesis', status: 'Standby', color: '#f472b6' },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
                    className="flex items-center justify-between rounded-xl px-4 py-3"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    <span className="text-[12px] text-slate-300 font-medium">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: item.color }} />
                      <span className="text-[11px] font-semibold" style={{ color: item.color }}>{item.status}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="relative z-10">
              <p className="text-[10px] text-slate-600 font-semibold tracking-widest uppercase">Encryption: AES-256 · TLS 1.3</p>
            </div>
          </div>

          {/* Right Panel — Login Form */}
          <div className="flex-1 flex flex-col justify-center p-10 lg:p-14"
            style={{ background: 'linear-gradient(160deg, rgba(15,16,25,0.98) 0%, rgba(10,11,18,0.99) 100%)' }}
          >
            {/* Mobile logo */}
            <div className="flex lg:hidden items-center gap-3 mb-8">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                <Shield size={18} className="text-indigo-400" />
              </div>
              <p className="text-white font-bold">Spatial OS</p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              {/* Heading */}
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight text-white">Welcome back</h1>
                <p className="text-text-secondary text-sm">Sign in to access your Spatial AR environment</p>
              </div>

              {/* Form */}
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider ml-1 flex items-center gap-2">
                    <Users size={10} className="text-indigo-400" /> Agent ID
                  </label>
                  <input
                    name="username"
                    type="text"
                    className="input-vortex h-13"
                    style={{ height: '52px', borderColor: 'rgba(99,102,241,0.15)' }}
                    placeholder="Enter your workspace ID"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider ml-1 flex items-center gap-2">
                    <Shield size={10} className="text-emerald-400" /> Passcode
                  </label>
                  <input
                    name="password"
                    type="password"
                    className="input-vortex h-13"
                    style={{ height: '52px', borderColor: 'rgba(52,211,153,0.12)' }}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  className="w-full h-14 rounded-2xl font-bold text-[15px] tracking-wide transition-all duration-300 relative overflow-hidden group"
                  style={{ background: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)', color: 'white', boxShadow: '0 0 40px rgba(99,102,241,0.3), 0 8px 24px rgba(0,0,0,0.4)' }}
                >
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Zap size={16} />
                    Enter Workspace
                  </span>
                </motion.button>
              </form>

              {/* Footer */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex-1 h-px bg-white/[0.06]" />
                <div className="flex items-center gap-2 text-[10px] text-slate-600 font-semibold tracking-widest uppercase">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Secure Connection
                </div>
                <div className="flex-1 h-px bg-white/[0.06]" />
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-transparent">
      {/* Dynamic Background Effects */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-600/10 blur-[100px]" />
      </div>

      {/* Sidebar */}
      <aside className="w-80 glass-panel m-6 mr-0 hidden lg:flex flex-col p-8 sticky top-6 h-[calc(100vh-48px)] z-10 transition-all duration-300">
        <div className="flex items-center gap-4 mb-12 px-2">
          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 shadow-inner">
            <Shield className="text-white w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-white leading-none">Spatial OS</span>
            <span className="text-[10px] text-text-secondary font-semibold tracking-widest uppercase">Environment</span>
          </div>
        </div>

        <nav className="flex-1 space-y-3">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="COMMAND CENTER" 
            active={activeTab === 'home'} 
            onClick={() => setActiveTab('home')} 
          />
          <SidebarItem 
            icon={Layers} 
            label="AR SCENE MANAGER" 
            active={activeTab === 'pipelines'} 
            onClick={() => setActiveTab('pipelines')} 
          />
          <SidebarItem 
            icon={Users} 
            label="PERSONNEL CONTROL" 
            active={activeTab === 'personnel'} 
            onClick={() => setActiveTab('personnel')} 
          />
          <SidebarItem 
            icon={Database} 
            label="SPATIAL ASSETS" 
            active={activeTab === 'grid'} 
            onClick={() => setActiveTab('grid')} 
          />
          <SidebarItem 
            icon={Activity} 
            label="HOLOGRAPHIC LOGS" 
            active={activeTab === 'logs'} 
            onClick={() => setActiveTab('logs')} 
          />
          <SidebarItem 
            icon={Settings} 
            label="CORE CONFIG" 
            active={activeTab === 'config'} 
            onClick={() => setActiveTab('config')} 
          />
          <SidebarItem 
            icon={Key} 
            label="API KEYS" 
            active={activeTab === 'api-keys'} 
            onClick={() => setActiveTab('api-keys')} 
          />
        </nav>

        <div className="pt-8 border-t border-white/5 mt-auto">
          <motion.div 
            whileHover={{ x: 4 }}
            className="flex items-center gap-3 p-4 text-red-400/60 hover:text-red-400 transition-all cursor-pointer hover:bg-red-400/5 rounded-xl group"
            onClick={handleLogout}
          >
            <LogOut size={20} className="group-hover:rotate-12 transition-transform" />
            <span className="font-bold text-xs tracking-widest uppercase">Kill Connection</span>
          </motion.div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 overflow-y-auto relative z-10 w-full max-w-[100vw] overflow-x-hidden">
        <header className="flex flex-col 2xl:flex-row justify-between items-start 2xl:items-center gap-6 mb-12 bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-md shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              >
                <Activity size={28} className="text-slate-300" />
              </motion.div>
              Dashboard
            </h1>
            <div className="hidden sm:block h-8 w-px bg-white/10 mx-2"></div>
            <div className="flex items-center gap-2 text-[11px] text-text-secondary font-medium tracking-wide uppercase bg-black/20 py-1.5 px-4 rounded-full border border-white/5 shadow-inner">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.4)]" />
                Network Optimal
              </span>
              <span className="opacity-30 mx-1">•</span>
              <span>Node Alpha</span>
            </div>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-wrap sm:flex-nowrap gap-4 items-center w-full 2xl:w-auto"
          >
            <div className="hidden md:flex gap-4 mr-4 border-r border-white/10 pr-8">
               <StatIndicator label="System Status" value="Online" icon={Shield} color="text-emerald-400" />
               <StatIndicator label="Active Nodes" value="1" icon={Cpu} color="text-slate-300" />
            </div>
            <div className="glass-panel px-5 py-2.5 flex items-center gap-4">
                <div className="flex flex-col items-end">
                <span className="text-[10px] text-text-secondary font-semibold tracking-wider uppercase">Authorized Agent</span>
                <span className="text-[15px] font-bold text-white tracking-tight">{username}</span>
                </div>
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-slate-400 to-slate-700 p-[1px] shadow-lg">
                <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
                    <Layers size={18} className="text-slate-300" />
                </div>
                </div>
            </div>
          </motion.div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <DashboardHome stats={stats} onNavigateToTab={setActiveTab} />
            </motion.div>
          )}

          {activeTab === 'pipelines' && (
            <motion.div
              key="pipelines"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
                <div className="space-y-10">
                  <JobCreator onJobCreated={() => setRefreshJobs(prev => prev + 1)} />
                </div>
                <div className="space-y-10">
                  <JobTable refreshTrigger={refreshJobs} />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'personnel' && (
            <motion.div
              key="personnel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <PersonnelControl />
            </motion.div>
          )}

          {activeTab === 'grid' && (
            <motion.div
              key="grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <SpatialAssetManager />
            </motion.div>
          )}

          {activeTab === 'config' && (
            <motion.div
              key="config"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <CoreConfig />
            </motion.div>
          )}

          {activeTab === 'logs' && (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <HolographicLogs />
            </motion.div>
          )}

          {activeTab === 'api-keys' && (
            <motion.div
              key="api-keys"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <APIKeyManager />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
