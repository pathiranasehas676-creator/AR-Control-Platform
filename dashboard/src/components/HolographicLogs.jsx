import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Shield, Activity, Cpu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const HolographicLogs = () => {
    const [logs, setLogs] = useState([]);
    const scrollRef = useRef(null);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get(`${API_BASE}/admin/logs`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                setLogs(response.data);
            } catch (err) {
                console.error('Log fetch error:', err);
            }
        };

        fetchLogs();
        const interval = setInterval(fetchLogs, 2000); // 2s polling
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs]);

    const getLevelColor = (level) => {
        switch (level) {
            case 'ERROR': return 'text-red-400';
            case 'SUCCESS': return 'text-green-400';
            case 'AI_TEXT': return 'text-indigo-400';
            case 'AI_VOICE': return 'text-purple-400';
            case 'CONFIG': return 'text-yellow-400';
            default: return 'text-blue-400';
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel min-h-[600px] flex flex-col p-6 relative overflow-hidden"
        >
            <div className="absolute top-0 right-0 p-8 opacity-5">
                <Terminal size={200} />
            </div>

            <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                        <Terminal className="text-indigo-400 w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tighter">HOLOGRAPHIC LOGS</h2>
                        <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-text-secondary uppercase">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                            Live Telemetry Stream
                        </div>
                    </div>
                </div>
                <div className="flex gap-4">
                    <div className="glass-card px-4 py-2 flex items-center gap-2 border-white/5">
                        <Cpu size={14} className="text-blue-400" />
                        <span className="text-[10px] font-bold text-text-secondary uppercase">Buffer: {logs.length}/100</span>
                    </div>
                </div>
            </div>

            <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto space-y-2 font-mono text-sm custom-scrollbar pr-4"
            >
                <AnimatePresence initial={false}>
                    {logs.map((log, i) => (
                        <motion.div 
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex gap-4 p-2 hover:bg-white/5 rounded-lg transition-colors group"
                        >
                            <span className="text-text-secondary opacity-30 font-bold shrink-0">[{log.time}]</span>
                            <span className={`font-bold shrink-0 min-w-[80px] ${getLevelColor(log.level)}`}>
                                {log.level}
                            </span>
                            <span className="text-white/80 group-hover:text-white transition-colors">
                                {log.message}
                            </span>
                        </motion.div>
                    ))}
                </AnimatePresence>
                {logs.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center opacity-20">
                        <Activity size={48} className="animate-pulse mb-4" />
                        <p className="font-bold tracking-widest uppercase text-xs">Waiting for system uplink...</p>
                    </div>
                )}
            </div>

            <div className="mt-6 pt-6 border-t border-white/5 flex justify-between items-center text-[10px] font-bold text-dim tracking-widest uppercase">
                <span>Node Identity: Vertex-Terminal-01</span>
                <span>Security Level: Alpha-Clearance</span>
            </div>
        </motion.div>
    );
};

export default HolographicLogs;
