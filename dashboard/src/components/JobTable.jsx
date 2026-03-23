import React, { useEffect, useState } from 'react';
import { RefreshCw, Play, Box, CheckCircle, Clock, AlertCircle, ExternalLink, Loader2, List } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const JobTable = ({ refreshTrigger }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [visemePreview, setVisemePreview] = useState(null);

  useEffect(() => {
    if (selectedJob && selectedJob.result.visemeUrl) {
      axios.get(`${API_BASE}${selectedJob.result.visemeUrl}`)
        .then(res => setVisemePreview(res.data.visemes.slice(0, 10)))
        .catch(err => console.error("Viseme fetch error:", err));
    } else {
      setVisemePreview(null);
    }
  }, [selectedJob]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/admin/jobs`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setJobs(response.data.reverse()); // Latest first
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000); // Polling every 5s
    return () => clearInterval(interval);
  }, [refreshTrigger]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle className="text-emerald-400" size={16} />;
      case 'processing': return <Loader2 className="text-indigo-400 animate-spin" size={16} />;
      case 'failed': return <AlertCircle className="text-rose-400" size={16} />;
      default: return <Clock className="text-slate-500" size={16} />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5 }}
      className="glass-card flex flex-col h-full"
    >
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-500/10 flex items-center justify-center border border-slate-500/20 shadow-inner">
            <List className="text-slate-400 w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <h3 className="text-xl font-bold tracking-tight text-white leading-none">AR Stream Operations</h3>
            <span className="text-[10px] text-text-secondary font-medium tracking-widest uppercase mt-1">Live Scene Generations</span>
          </div>
        </div>
        <motion.button 
          whileHover={{ rotate: 180 }}
          onClick={fetchJobs}
          className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors border border-white/5 shadow-sm"
        >
          <RefreshCw size={18} className={loading ? "animate-spin text-indigo-400" : ""} />
        </motion.button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-2">
          <thead>
            <tr className="text-text-secondary text-[11px] font-semibold tracking-wider uppercase border-b border-white/5 pb-2">
              <th className="px-4 py-2">Scene ID</th>
              <th className="px-4 py-2">Location Target</th>
              <th className="px-4 py-2">Progress</th>
              <th className="px-4 py-2 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {jobs.map((job) => (
                <motion.tr 
                  key={job.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group"
                >
                  <td className="px-4 py-4 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors rounded-l-2xl border-l border-t border-b border-white/5">
                    <span className="font-mono text-[11px] text-indigo-400/80 font-medium bg-indigo-500/5 px-2.5 py-1.5 rounded-lg border border-indigo-500/10">
                      {job.id.split('_')[1]}
                    </span>
                  </td>
                  <td className="px-4 py-4 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors border-t border-b border-white/5">
                    <div className="font-bold text-sm text-white">{job.place}</div>
                    <div className="text-[9px] text-text-secondary font-bold tracking-widest uppercase opacity-40">{job.mode}</div>
                  </td>
                  <td className="px-4 py-4 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors border-t border-b border-white/5">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(job.status)}
                      <span className={`text-[10px] font-black tracking-widest uppercase ${job.status === 'completed' ? 'text-green-400' : 'text-text-secondary'}`}>
                        {job.status}
                      </span>
                        {job.status === 'completed' && job.result && (
                          <motion.button 
                            whileHover={{ scale: 1.1 }}
                            onClick={() => setSelectedJob(job)}
                            className="p-1.5 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-all font-bold text-[10px] uppercase flex items-center gap-2"
                            title="Inspect Assets"
                          >
                            <ExternalLink size={12} />
                            Inspect
                          </motion.button>
                        )}
                      </div>
                    </td>
                  <td className="px-4 py-4 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors rounded-r-xl border-r border-t border-b border-white/5 text-right">
                    <span className="text-[10px] font-mono text-text-secondary opacity-60">
                      {new Date(job.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* ASSET INSPECTOR MODAL */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedJob(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 50 }}
              className="glass-panel w-full max-w-4xl max-h-[80vh] overflow-hidden flex flex-col relative z-10 p-8"
            >
              <div className="flex justify-between items-start mb-10">
                <div className="flex gap-6 items-center">
                  <div className="p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                    <Box className="text-indigo-400 w-8 h-8" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-white tracking-tighter uppercase">{selectedJob.place}</h2>
                    <p className="text-sm font-bold text-text-secondary tracking-widest uppercase opacity-60">
                      AR Spatial Payload: {selectedJob.id}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedJob(null)}
                  className="p-3 hover:bg-white/10 rounded-xl transition-colors text-text-secondary hover:text-white"
                >
                  <RefreshCw className="rotate-45" size={24} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto pr-4 custom-scrollbar">
                {/* 1. NARRATIVE PREVIEW */}
                <div className="glass-card border-white/5 space-y-6">
                    <h4 className="text-xs font-black tracking-widest text-indigo-400 uppercase">Neural Voice Output</h4>
                    <div className="space-y-4">
                        <audio 
                            src={`${API_BASE}${selectedJob.result.audioUrl}`} 
                            controls 
                            className="w-full accent-indigo-500 h-10 opacity-70 hover:opacity-100 transition-opacity"
                        />
                        <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                            <p className="text-xs text-text-secondary leading-relaxed italic">
                                "Synthesized voice frequency matched to narrator ID. Ready for real-time streaming."
                            </p>
                        </div>
                    </div>
                </div>

                {/* 2. VISEME DATA */}
                <div className="glass-card border-white/5 space-y-6">
                    <h4 className="text-xs font-black tracking-widest text-purple-400 uppercase">Viseme Sync Stream</h4>
                    <div className="bg-black/60 rounded-xl p-4 font-mono text-[10px] text-purple-300/60 h-40 overflow-hidden relative">
                         <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black pointer-events-none" />
                         {visemePreview ? (
                            <pre>{JSON.stringify(visemePreview, null, 2)}...</pre>
                         ) : (
                            <pre>{selectedJob.result.visemeUrl}</pre>
                         )}
                         <p className="absolute bottom-4 left-4 font-bold text-purple-400">LIQUID-ANIMATION READY</p>
                    </div>
                </div>

                {/* 3. 3D MODELS */}
                <div className="glass-card border-white/5 flex flex-col items-center justify-center py-10 gap-4">
                    <div className="w-16 h-16 rounded-full border border-dashed border-white/20 flex items-center justify-center animate-spin-slow">
                        <Box className="text-text-secondary opacity-30" size={32} />
                    </div>
                    <p className="text-[10px] font-black tracking-[0.3em] text-text-secondary uppercase">Spatial Mesh Compiled</p>
                    <a 
                      href={`${API_BASE}${selectedJob.result.modelUrl}`}
                      target="_blank"
                      className="px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-black tracking-widest transition-all uppercase"
                    >
                      Export .GLB
                    </a>
                </div>

                {/* 4. UNITY SYNC */}
                <div className="glass-card bg-indigo-500/5 border-indigo-500/20 flex flex-col items-center justify-center py-10 gap-4">
                    <Activity className="text-indigo-400 animate-pulse" size={40} />
                    <p className="text-[10px] font-black tracking-[0.3em] text-indigo-400 uppercase">Unity Deep-Link Active</p>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => {
                          window.location.href = `vortex://sync?id=${selectedJob.id}`;
                          alert(`Attempting to launch Unity Vortex with Job ID: ${selectedJob.id}`);
                        }}
                        className="px-8 py-3 rounded-xl bg-indigo-500 text-black text-xs font-black tracking-widest transition-all uppercase shadow-[0_0_20px_rgba(6,182,212,0.5)] hover:shadow-indigo-500/80"
                      >
                        Sync to AR
                      </button>
                      <button 
                         onClick={() => {
                           navigator.clipboard.writeText(selectedJob.id);
                           alert("Job ID Copied to Clipboard");
                         }}
                         className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-black tracking-widest uppercase transition-all"
                      >
                        Copy ID
                      </button>
                    </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-white/5 flex justify-between items-center text-[10px] font-bold text-dim tracking-widest uppercase">
                 <span>Asset Health: Optimization 100%</span>
                 <span>Vortex Engine v3.0</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default JobTable;
