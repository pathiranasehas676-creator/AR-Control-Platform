import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Database, Settings, Shield,
  Cpu, Activity, Zap, Users, Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

// Views
import DashboardHome from './components/DashboardHome';
import JobTable from './components/JobTable';
import SpatialAssetManager from './components/SpatialAssetManager';
import APIKeyManager from './components/APIKeyManager';

const API_BASE = 'http://localhost:8000';
axios.defaults.baseURL = API_BASE;

const NavItem = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`nav-item-pro w-full ${active ? 'active' : ''}`}
  >
    <Icon size={18} />
    <span className="flex-1 text-left">{label}</span>
  </button>
);

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState({ name: 'Admin', role: 'System Architect' });
  const [stats, setStats] = useState({ active: 0, completed: 0 });

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    
    // Axios global auth interceptor
    const token = localStorage.getItem('token');
    if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        fetchStats();
    }
    
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/stats`);
      setStats(response.data);
    } catch (err) {
      console.error('Stats fetch failed');
    }
  };

  // Auth handlers removed

  // Auth Guard & Routing Removed

  return (
    <div className="min-h-screen flex bg-app">
      {/* Sidebar */}
      <aside className="w-[280px] bg-sidebar border-r border-white/5 flex flex-col p-6 fixed inset-y-0 left-0 z-50">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Zap className="text-white w-5 h-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white">AR ENGINE</span>
        </div>

        <nav className="flex-1 space-y-1">
          <NavItem icon={LayoutDashboard} label="Overview" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
          <NavItem icon={Activity} label="Tasks" active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} />
          <NavItem icon={Users} label="Agents" active={activeTab === 'agents'} onClick={() => setActiveTab('agents')} />
          <NavItem icon={Database} label="Assets" active={activeTab === 'assets'} onClick={() => setActiveTab('assets')} />
          <NavItem icon={Shield} label="API Keys" active={activeTab === 'keys'} onClick={() => setActiveTab('keys')} />
          <NavItem icon={Settings} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>

        <div className="pt-6 border-t border-white/5 mt-auto">
          <div className="flex items-center gap-3 mb-6 px-2">
             <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center">
                <Users size={16} className="text-slate-400" />
             </div>
             <div className="flex flex-col">
                <span className="text-xs font-bold text-white">{user.name}</span>
                <span className="text-[10px] text-slate-500 font-medium uppercase">{user.role}</span>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-[280px] flex flex-col">
        {/* Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-10 bg-app/80 backdrop-blur-md sticky top-0 z-40">
           <div className="flex items-center gap-4">
              <h2 className="text-lg font-bold text-white capitalize">{activeTab}</h2>
              <div className="h-4 w-px bg-white/10" />
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                 <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">System Operational</span>
              </div>
           </div>

           <div className="flex items-center gap-6">
              <div className="hidden lg:flex items-center gap-6 pr-6 border-r border-white/5">
                 <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Latency</span>
                    <span className="text-xs font-bold text-white">12ms</span>
                 </div>
                 <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Stream</span>
                    <span className="text-xs font-bold text-white">4.2 Gbps</span>
                 </div>
              </div>
              <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
                 <Bell size={20} />
                 <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-500 rounded-full border-2 border-app" />
              </button>
           </div>
        </header>

        {/* View Content */}
        <main className="p-10">
          <AnimatePresence mode="wait">
             <motion.div
               key={activeTab}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.2 }}
             >
               {activeTab === 'overview' && <DashboardHome stats={stats} onNavigateToTab={setActiveTab} />}
               {activeTab === 'tasks' && <JobTable />}
               {activeTab === 'assets' && <SpatialAssetManager />}
               {activeTab === 'keys' && <APIKeyManager />}
               {activeTab !== 'overview' && activeTab !== 'tasks' && activeTab !== 'assets' && activeTab !== 'keys' && (
                 <div className="flex flex-col items-center justify-center py-24 space-y-4 opacity-40">
                    <Cpu size={48} className="text-slate-500" />
                    <p className="text-sm font-bold uppercase tracking-[0.2em]">{activeTab} module Under Construction</p>
                 </div>
               )}
             </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default App;
