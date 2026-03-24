import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, Activity, CheckCircle, Clock, 
  ArrowUpRight, ArrowDownRight, MoreHorizontal,
  Server, Cpu, Database, Network, Send, Wifi, WifiOff
} from 'lucide-react';
import axios from 'axios';
import JobCreator from './JobCreator';
import LiveChart from './LiveChart';
import { useWebSocket } from '../hooks/useWebSocket';

const MetricCard = ({ label, value, trend, icon: Icon, description }) => (
  <div className="card-pro p-6 flex flex-col justify-between group">
    <div className="flex justify-between items-start mb-4">
      <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-center group-hover:bg-blue-500/10 group-hover:border-blue-500/20 transition-all">
        <Icon className="text-slate-400 group-hover:text-blue-400 transition-colors" size={20} />
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg ${
          trend > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
        }`}>
          {trend > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <h3 className="text-2xl font-bold text-white mb-1">{value}</h3>
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{label}</p>
    </div>
    {description && (
      <p className="text-[10px] text-slate-600 font-medium mt-4 border-t border-white/5 pt-3">
        {description}
      </p>
    )}
  </div>
);

const ActivityRow = ({ title, time, status, detail }) => (
  <div className="flex items-center justify-between p-4 bg-white/[0.02] hover:bg-white/[0.04] transition-all rounded-xl border border-white/5">
    <div className="flex items-center gap-4">
      <div className={`w-2 h-2 rounded-full ${
        status === 'success' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 
        status === 'progress' ? 'bg-blue-500 animate-pulse' : 'bg-slate-600'
      }`} />
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-white">{title}</span>
        <span className="text-[10px] text-slate-500 font-medium">{detail}</span>
      </div>
    </div>
    <span className="text-[10px] font-mono text-slate-600">{time}</span>
  </div>
);

const DashboardHome = ({ onNavigateToTab }) => {
  const [liveStats, setLiveStats] = useState({
    total_jobs: '—', completed: '—', processing: '—',
    failed: '—', active_api_keys: '—', ws_clients: 0
  });
  const [liveActivity, setLiveActivity] = useState([]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get('/admin/stats/live');
      setLiveStats(res.data);
    } catch { /* silently ignore — dashboard still usable */ }
  }, []);

  // WebSocket live updates 
  const { isConnected } = useWebSocket(useCallback((msg) => {
    if (msg.type === 'job_created') {
      setLiveActivity(prev => [{
        title: `Job Created: ${msg.job.place}`,
        detail: `${msg.job.mode} • ${msg.job.language}`,
        status: 'progress',
        time: new Date().toLocaleTimeString()
      }, ...prev].slice(0, 5));
      fetchStats(); // refresh counts
    } else if (msg.type === 'job_updated') {
      fetchStats();
    }
  }, [fetchStats]));

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  return (
    <div className="space-y-10 animate-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Dispatch - Left */}
        <div className="lg:col-span-1">
           <JobCreator onJobCreated={() => onNavigateToTab('tasks')} />
        </div>

        {/* Stats Grid - Right Column Span */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <MetricCard 
                label="Active Pipelines" 
                value={liveStats.processing ?? '—'} 
                trend={null} 
                icon={Cpu} 
                description="Jobs currently processing"
            />
            <MetricCard 
                label="Completed Pipelines" 
                value={liveStats.completed ?? '—'} 
                trend={5} 
                icon={CheckCircle} 
                description="Total successful AR jobs"
            />
             <MetricCard 
                label="Active API Keys" 
                value={`${liveStats.active_api_keys ?? '—'} / ${liveStats.total_api_keys ?? '—'}`} 
                trend={null} 
                icon={Zap} 
                description="Keys available for rotation"
            />
            <MetricCard 
                label="WS Clients" 
                value={liveStats.ws_clients ?? '—'} 
                icon={Activity} 
                description={isConnected ? 'Live feed connected' : 'Reconnecting...'}
            />
        </div>
      </div>

      {/* Live Chart — job activity over time */}
      <LiveChart />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center px-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-[0.2em]">Live Operation Stream</h3>
            <button 
                onClick={() => onNavigateToTab('tasks')}
                className="text-[10px] font-bold text-blue-400 hover:text-blue-300 transition-colors uppercase tracking-widest"
            >
                View Inspector
            </button>
          </div>
          <div className="card-pro p-2 flex flex-col gap-2">
             {liveActivity.length > 0 ? liveActivity.map((item, i) => (
               <ActivityRow key={i} title={item.title} detail={item.detail} status={item.status} time={item.time} />
             )) : (
               <>
                 <ActivityRow title="Vector Retrieval" detail="Agent-03 • Chunk ID: 9482" status="success" time="12:04:12" />
                 <ActivityRow title="Audio Synthesis" detail="Narrative Stream • 4.2s" status="progress" time="12:04:10" />
                 <ActivityRow title="Mesh Optimization" detail="Geometry Batch • High-Density" status="success" time="12:03:55" />
                 <ActivityRow title="OAuth Handshake" detail="Gateway Alpha • Secure" status="success" time="12:03:42" />
               </>
             )}
          </div>
        </div>

        {/* System Load */}
        <div className="space-y-6">
           <h3 className="text-sm font-bold text-white uppercase tracking-[0.2em] px-2">Infrastructure</h3>
           <div className="card-pro p-8 flex flex-col gap-8">
              <div className="space-y-3">
                 <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider">
                    <span className="text-slate-500">Neural Engine</span>
                    <span className="text-white">68%</span>
                 </div>
                 <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '68%' }}
                        className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                    />
                 </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-white/5">
                 <div className="flex items-center gap-3">
                    <Server size={14} className="text-slate-500" />
                    <span className="text-xs font-medium text-slate-300">Cluster Alpha-9</span>
                    <span className="ml-auto text-[10px] font-bold text-emerald-400 uppercase">Stable</span>
                 </div>
                 <div className="flex items-center gap-3">
                    <Database size={14} className="text-slate-500" />
                    <span className="text-xs font-medium text-slate-300">Vector Store Hub</span>
                    <span className="ml-auto text-[10px] font-bold text-emerald-400 uppercase">Optimal</span>
                 </div>
                 <div className="flex items-center gap-3">
                    <Network size={14} className="text-slate-500" />
                    <span className="text-xs font-medium text-slate-300">Relay Gateway</span>
                    <span className="ml-auto text-[10px] font-bold text-blue-400 uppercase">Standard</span>
                 </div>
              </div>

              <button className="btn-pro btn-pro-ghost w-full justify-between mt-4 border border-white/5">
                 <span className="text-xs">Advanced Metrics</span>
                 <ArrowUpRight size={14} />
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
