import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Trash2, UserPlus, Shield, Key, AlertCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const PersonnelControl = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`${API_BASE}/admin/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setUsers(response.data);
            setError(null);
        } catch (err) {
            console.error('User list fetch error:', err);
            setError("Access denied or connection lost.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchUsers(); }, []);

    const handleDeleteUser = async (user_id) => {
        if (!window.confirm("ARE YOU SURE? This operation is irreversible and will sever all neural links.")) return;
        
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_BASE}/admin/users/${user_id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            fetchUsers();
            alert("User deleted successfully.");
        } catch (err) {
            console.error('User delete error:', err);
            alert(err.response?.data?.detail || "Delete operation failed.");
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-10 max-w-7xl mx-auto"
        >
            <div className="flex justify-between items-center px-4">
                <div className="flex gap-6 items-center">
                    <div className="w-16 h-16 bg-white/5 rounded-[24px] border border-white/10 flex items-center justify-center neon-glow-indigo">
                        <Users className="text-white w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none italic">Personnel</h2>
                        <p className="text-[10px] text-indigo-400 font-black tracking-[0.4em] uppercase mt-2">
                            Neural Clearance • Security Level Alpha
                        </p>
                    </div>
                </div>
                <div className="flex gap-4">
                     <button className="glass-card px-8 py-4 flex items-center gap-4 group">
                        <UserPlus size={18} className="text-indigo-400 group-hover:animate-pulse" />
                        <span className="text-[10px] font-black text-white/50 tracking-widest uppercase">Register Operator</span>
                    </button>
                    <button 
                        onClick={fetchUsers}
                        className="w-14 h-14 flex items-center justify-center rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all"
                    >
                        <Shield className="text-white/40 hover:text-indigo-400 transition-colors" size={20} />
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-6 bg-red-400/10 border border-red-400/20 rounded-2xl flex items-center gap-4 text-red-400 font-bold uppercase tracking-widest text-xs">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            <div className="glass-panel overflow-hidden p-8 px-4">
                <table className="w-full text-left border-separate border-spacing-y-3">
                    <thead>
                        <tr className="text-white/20 text-[9px] font-black tracking-[0.2em] uppercase">
                            <th className="px-8 py-4">Entity ID</th>
                            <th className="px-8 py-4">Subject Alias</th>
                            <th className="px-8 py-4">Clearance Status</th>
                            <th className="px-8 py-4 text-right">Synchronization</th>
                        </tr>
                    </thead>
                    <tbody>
                        <AnimatePresence>
                            {users.map((user) => (
                                <motion.tr 
                                    key={user.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="group"
                                >
                                    <td className="px-8 py-6 bg-white/[0.03] group-hover:bg-white/[0.06] transition-all rounded-l-2xl border-l border-t border-b border-white/5">
                                        <span className="font-mono text-[10px] text-indigo-400 font-bold tracking-widest bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/10">
                                            {user.id}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6 bg-white/[0.03] group-hover:bg-white/[0.06] transition-all border-t border-b border-white/5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center font-black text-xs text-white uppercase tracking-tighter shadow-inner group-hover:scale-110 transition-transform">
                                                {user.username[0]}
                                            </div>
                                            <span className="text-xl font-black text-white tracking-tighter uppercase">{user.username}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 bg-white/[0.03] group-hover:bg-white/[0.06] transition-all border-t border-b border-white/5">
                                        <div className="flex items-center gap-3 text-[10px] font-black tracking-widest text-emerald-400 uppercase">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                            Level-Alpha
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 bg-white/[0.03] group-hover:bg-white/[0.06] transition-all rounded-r-2xl border-r border-t border-b border-white/5 text-right">
                                        <div className="flex gap-4 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-all border border-white/5">
                                                <Key size={16} />
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteUser(user.id)}
                                                className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-all border border-white/5"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </motion.tr>
                            ))}
                        </AnimatePresence>
                    </tbody>
                </table>
                {users.length === 0 && !loading && (
                    <div className="p-20 text-center space-y-4 opacity-30">
                        <Users size={64} className="mx-auto" />
                        <p className="font-black text-xs uppercase tracking-[.4em]">Zero Personnel Detected</p>
                    </div>
                )}
            </div>

            <div className="flex justify-between items-center text-[10px] font-black text-dim tracking-[.4em] uppercase opacity-40">
                <span>Total Entities In Matrix: {users.length}</span>
                <span>Security Engine: 0.8.2-Vortex</span>
            </div>
        </motion.div>
    );
};

export default PersonnelControl;
