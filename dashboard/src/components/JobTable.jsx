import React, { useEffect, useState, useCallback } from 'react';
import { 
  RefreshCw, CheckCircle, Clock, AlertCircle, 
  ExternalLink, Loader2, List, MoreVertical,
  ChevronRight, Filter, Search, Wifi, WifiOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useWebSocket } from '../hooks/useWebSocket';
import ModelPreview from './ModelPreview';

const API_BASE = 'http://localhost:8000';

const StatusBadge = ({ status }) => {
  switch (status) {
    case 'completed': 
      return <span className="badge-pro badge-success"><CheckCircle size={10} /> Success</span>;
    case 'processing': 
      return <span className="badge-pro badge-info"><Loader2 size={10} className="animate-spin" /> In Progress</span>;
    case 'failed': 
      return <span className="badge-pro badge-danger"><AlertCircle size={10} /> Error</span>;
    default: 
      return <span className="badge-pro text-slate-500 bg-white/5 border border-white/5"><Clock size={10} /> Queued</span>;
  }
};

const JobTable = ({ refreshTrigger }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [liveFlash, setLiveFlash] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('/admin/jobs');
      setJobs(response.data.reverse());
    } catch (err) {
      console.error('Job fetch failed');
    } finally {
      setLoading(false);
    }
  }, []);

  // Real-time WebSocket — receive job events from the server
  const { isConnected } = useWebSocket(useCallback((msg) => {
    if (msg.type === 'job_created') {
      // Prepend new job instantly, then refetch for full data
      setJobs(prev => [msg.job, ...prev]);
      setLiveFlash(true);
      setTimeout(() => setLiveFlash(false), 1500);
    } else if (msg.type === 'job_updated') {
      // Update existing job status in-place
      setJobs(prev => prev.map(j => j.id === msg.job.id ? { ...j, ...msg.job } : j));
    }
  }, []));

  useEffect(() => {
    fetchJobs();
    // Fallback polling every 60s (WS handles real-time, this is backup)
    const interval = setInterval(fetchJobs, 60000);
    return () => clearInterval(interval);
  }, [refreshTrigger, fetchJobs]);

  return (
    <div className="space-y-6 animate-in">
      {/* Table Toolbar */}
      <div className="flex justify-between items-center px-2">
        <div className="flex items-center gap-4 flex-1 max-w-md">
           <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="Search by Node ID or Mode..." 
                className="input-pro pl-10 h-10 text-xs" 
              />
           </div>
           <button className="btn-pro btn-pro-ghost h-10 border border-white/5 px-3">
              <Filter size={16} className="text-slate-500" />
           </button>
        </div>
        
        <div className="flex items-center gap-3">
           {/* Live WebSocket indicator */}
           <div className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest transition-all duration-500 ${
             isConnected ? (liveFlash ? 'text-emerald-300' : 'text-emerald-500') : 'text-slate-600'
           }`}>
             {isConnected ? (
               <>
                 <span className="relative flex h-2 w-2">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                 </span>
                 Live
               </>
             ) : (
               <><WifiOff size={12}/> Reconnecting...</>
             )}
           </div>
           <button 
             onClick={fetchJobs} 
             className="btn-pro btn-pro-ghost h-10 w-10 border border-white/5 p-0"
           >
             <RefreshCw size={16} className={loading ? "animate-spin text-blue-400" : "text-slate-400"} />
           </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="card-pro overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/5">
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Pipeline Node</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Spatial Matrix</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Protocol Status</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Synchronization</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const isNew = (new Date() - new Date(job.created_at)) < 15000;
                return (
                  <tr 
                    key={job.id} 
                    className={`border-b border-white/5 hover:bg-white/[0.01] transition-colors group cursor-pointer ${isNew ? 'bg-blue-500/[0.02]' : ''}`}
                    onClick={() => setSelectedJob(job)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                         <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold border ${isNew ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-white/5 border-white/5 text-slate-500'}`}>
                            {isNew ? 'NEW' : 'ID'}
                         </div>
                         <span className={`text-xs font-mono font-bold transition-colors ${isNew ? 'text-blue-400' : 'text-slate-400'}`}>
                            {job.id.substring(0, 12)}...
                         </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex flex-col">
                          <span className="text-xs font-bold text-white mb-0.5">{job.place}</span>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{job.mode}</span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <StatusBadge status={job.status} />
                    </td>
                    <td className="px-6 py-4">
                       <span className="text-[11px] font-mono text-slate-500">
                          {new Date(job.created_at).toLocaleTimeString()}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <button className={`p-2 transition-colors group-hover:opacity-100 ${isNew ? 'text-blue-400 opacity-100' : 'text-slate-600 opacity-0 hover:text-white'}`}>
                          <ChevronRight size={18} />
                       </button>
                    </td>
                  </tr>
                );
              })}
              {jobs.length === 0 && (
                <tr>
                   <td colSpan="5" className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-2 opacity-30">
                         <List size={32} />
                         <span className="text-sm font-bold uppercase tracking-widest">No active tasks detected</span>
                      </div>
                   </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Overlay */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 z-[100] flex items-center justify-end">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
               onClick={() => setSelectedJob(null)}
            />
            <motion.div 
               initial={{ x: '100%' }}
               animate={{ x: 0 }}
               exit={{ x: '100%' }}
               transition={{ type: 'spring', damping: 25, stiffness: 200 }}
               className="relative w-full max-w-xl h-full bg-sidebar border-l border-white/5 shadow-2xl p-10 overflow-y-auto"
            >
               <div className="flex justify-between items-start mb-10">
                  <div className="space-y-2">
                     <h2 className="text-xl font-bold text-white tracking-tight">Task Inspector</h2>
                     <p className="text-xs font-mono text-slate-500">{selectedJob.id}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedJob(null)}
                    className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white"
                  >
                    <RefreshCw className="rotate-45" size={20} />
                  </button>
               </div>

               <div className="space-y-8">
                  {/* Meta Grid */}
                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Status</span>
                        <StatusBadge status={selectedJob.status} />
                     </div>
                     <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Timestamp</span>
                        <span className="text-xs font-bold text-white">{new Date(selectedJob.created_at).toLocaleString()}</span>
                     </div>
                  </div>

                  {/* Manifest Section */}
                  <div className="space-y-4">
                     <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] border-b border-white/5 pb-2">Manifest Details</h4>
                     <div className="space-y-3">
                        <div className="flex justify-between">
                           <span className="text-xs text-slate-400">Environment Target</span>
                           <span className="text-xs font-bold text-white">{selectedJob.place}</span>
                        </div>
                        <div className="flex justify-between">
                           <span className="text-xs text-slate-400">Processing Mode</span>
                           <span className="text-xs font-bold text-white">{selectedJob.mode}</span>
                        </div>
                     </div>
                  </div>

                  {/* Artifacts */}
                  {selectedJob.result && (
                    <div className="space-y-6">
                       <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] border-b border-white/5 pb-2">Generated Artifacts</h4>
                       
                       {/* 3D Visual Inspector */}
                       {selectedJob.result.modelUrl && (
                          <div className="space-y-3">
                             <span className="text-[10px] font-bold text-slate-500 uppercase">3D Spatial Matrix Visualizer</span>
                             <ModelPreview 
                                src={selectedJob.result.modelUrl} 
                                className="h-64 rounded-2xl border border-white/5 shadow-inner"
                             />
                          </div>
                       )}

                       <div className="grid grid-cols-1 gap-2">
                          {selectedJob.result.audioUrl && (
                             <a 
                               href={`${API_BASE}${selectedJob.result.audioUrl}`} 
                               target="_blank" 
                               className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl flex items-center justify-between transition-all group"
                             >
                                <div className="flex flex-col text-left">
                                   <span className="text-xs font-bold text-slate-300">Audio Stream Asset</span>
                                   <span className="text-[9px] text-slate-500 font-mono">stream-{selectedJob.id.substring(0,8)}.mp3</span>
                                </div>
                                <ExternalLink size={14} className="text-slate-500 group-hover:text-blue-400" />
                             </a>
                          )}
                          {selectedJob.result.modelUrl && (
                             <a 
                               href={`${API_BASE}${selectedJob.result.modelUrl}`} 
                               target="_blank" 
                               className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl flex items-center justify-between transition-all group"
                             >
                                <div className="flex flex-col text-left">
                                   <span className="text-xs font-bold text-slate-300">Spatial Mesh (.GLB)</span>
                                   <span className="text-[9px] text-slate-500 font-mono">mesh-{selectedJob.id.substring(0,8)}.glb</span>
                                </div>
                                <ExternalLink size={14} className="text-slate-500 group-hover:text-blue-400" />
                             </a>
                          )}
                       </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-10 border-t border-white/5">
                     <button className="btn-pro btn-pro-primary w-full h-12 uppercase tracking-[0.2em] text-xs">
                        Push to Production
                     </button>
                  </div>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default JobTable;
