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
            className="space-y-10"
        >
            <div className="flex justify-between items-center group">
                <div className="flex gap-4 items-center">
                    <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.1)]">
                        <Users className="text-blue-400 w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Personnel Control</h2>
                        <p className="text-sm font-bold text-text-secondary tracking-widest uppercase opacity-60">
                            Operator Clearance & Identity Management
                        </p>
                    </div>
                </div>
                <div className="flex gap-4">
                     <button className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-black text-[10px] uppercase tracking-[0.2em] text-white">
                        <UserPlus size={16} className="text-blue-400" />
                        Add Operator
                    </button>
                    <button 
                        onClick={fetchUsers}
                        className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/10 transition-colors"
                    >
                        <Shield className="text-blue-400" size={20} />
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-6 bg-red-400/10 border border-red-400/20 rounded-2xl flex items-center gap-4 text-red-400 font-bold uppercase tracking-widest text-xs">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            <div className="glass-panel overflow-hidden border-white/5 shadow-2xl">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="text-text-secondary text-[10px] font-black tracking-[0.3em] uppercase border-b border-white/5">
                            <th className="px-8 py-6">Operator ID</th>
                            <th className="px-8 py-6">Subject Identity</th>
                            <th className="px-8 py-6">Clearance Level</th>
                            <th className="px-8 py-6 text-right">Matrix Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        <AnimatePresence>
                            {users.map((user) => (
                                <motion.tr 
                                    key={user.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    className="group hover:bg-white/[0.02] transition-colors"
                                >
                                    <td className="px-8 py-8">
                                        <span className="font-mono text-[10px] text-blue-500 bg-blue-500/5 px-2 py-1 rounded-md font-bold transition-all group-hover:bg-blue-500/10">
                                            {user.id}
                                        </span>
                                    </td>
                                    <td className="px-8 py-8">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500/20 to-indigo-500/20 border border-white/10 flex items-center justify-center font-black text-xs text-white uppercase tracking-tighter shadow-inner">
                                                {user.username[0]}
                                            </div>
                                            <span className="text-lg font-black text-white tracking-tighter uppercase">{user.username}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-8">
                                        <div className="flex items-center gap-2 text-[10px] font-black tracking-widest text-text-secondary uppercase">
                                            <Shield size={12} className="text-green-500/60" />
                                            Level-Alpha
                                        </div>
                                    </td>
                                    <td className="px-8 py-8 text-right">
                                        <div className="flex gap-4 justify-end">
                                            <button className="p-3 bg-white/5 rounded-xl text-text-secondary hover:text-white hover:bg-white/10 transition-all border border-transparent hover:border-white/10 group-hover:scale-105">
                                                <Key size={18} />
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteUser(user.id)}
                                                className="p-3 bg-white/5 rounded-xl text-red-400 group-hover:bg-red-400/10 group-hover:text-red-400 transition-all border border-transparent hover:border-red-400/20 group-hover:scale-110"
                                            >
                                                <Trash2 size={18} />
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
