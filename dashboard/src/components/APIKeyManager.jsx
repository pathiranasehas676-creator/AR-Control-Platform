import React, { useState, useEffect } from 'react';
import { 
  Key, Shield, Plus, Trash2, Edit3, Eye, EyeOff, 
  Save, X, CheckCircle, AlertCircle, Loader2, RefreshCw, 
  Layers, ExternalLink, Copy, Check, Power, Zap, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const APIKeyManager = () => {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [formData, setFormData] = useState({ name: '', key_value: '', provider: 'openai', description: '' });
  const [visibleKeys, setVisibleKeys] = useState({});
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    fetchKeys();
  }, []);

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/admin/api-keys');
      setKeys(response.data);
    } catch (err) {
      console.error('Failed to fetch API keys');
    } finally {
      setLoading(false);
    }
  };

  const toggleKeyVisibility = (id) => {
    setVisibleKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (keyText, id) => {
    navigator.clipboard.writeText(keyText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenAdd = () => {
    setEditingKey(null);
    setFormData({ name: '', key_value: '', provider: 'openai', description: '' });
    setShowAddModal(true);
  };

  const handleOpenEdit = (key) => {
    setEditingKey(key);
    setFormData({ 
      name: key.name, 
      key_value: '', 
      provider: key.provider, 
      description: key.description || '',
      status: key.status 
    });
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (editingKey) {
        await axios.put(`/admin/api-keys/${editingKey.id}`, formData);
      } else {
        await axios.post('/admin/api-keys', formData);
      }
      setShowAddModal(false);
      fetchKeys();
    } catch (err) {
      alert('Action failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Security clearance required. Delete this key?')) return;
    try {
      await axios.delete(`/admin/api-keys/${id}`);
      fetchKeys();
    } catch (err) {
      alert('Delete failed');
    }
  };

  const handleResetProvider = async (provider) => {
    if (!window.confirm(`Reset all ${provider} key statuses to active? This clears exhaustion flags.`)) return;
    setActionLoading(true);
    try {
      await axios.post(`/admin/api-keys/reset/${provider}`);
      fetchKeys();
    } catch (err) {
      alert('Reset failed');
    } finally {
      setActionLoading(true); // Temporary to show loading
      setTimeout(() => setActionLoading(false), 500);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await axios.post(`/admin/api-keys/${id}/toggle`);
      fetchKeys();
    } catch (err) {
      alert('Toggle failed');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'exhausted': return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
      case 'inactive': return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
      default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    }
  };

  if (loading) {
     return (
       <div className="flex flex-col items-center justify-center p-32 space-y-4 opacity-50">
         <Loader2 className="animate-spin text-blue-500" size={40} />
         <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-slate-400">Synchronizing Vault...</p>
       </div>
     );
  }

  return (
    <div className="space-y-12 animate-in pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-2">
         <div className="space-y-2">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Key className="text-blue-500" size={20} />
               </div>
               <h3 className="text-lg font-bold text-white tracking-tight">Security & Governance</h3>
            </div>
            <p className="text-xs text-slate-500 font-medium max-w-lg leading-relaxed">
               Manage neural intelligence bridge tokens. Automated rotation ensures high-availability across OpenAI, Gemini, and ElevenLabs clusters.
            </p>
         </div>
         <div className="flex gap-4 w-full md:w-auto">
            <button 
               onClick={handleOpenAdd}
               className="btn-pro btn-pro-primary h-12 px-8 text-[11px] uppercase tracking-[0.2em] flex-1 md:flex-none"
            >
               <Plus size={16} className="mr-2" />
               Register New Key
            </button>
         </div>
      </div>

      {/* Quick Provider Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
         {['openai', 'gemini', 'elevenlabs'].map(provider => (
            <div key={provider} className="card-pro p-6 flex items-center justify-between group">
               <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg bg-white/5 border border-white/5 group-hover:border-white/10 transition-colors`}>
                     <Layers size={18} className="text-slate-400" />
                  </div>
                  <div className="flex flex-col">
                     <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{provider} Quota</span>
                     <span className="text-xs font-bold text-white capitalize">{provider === 'openai' ? 'GPT-4o / Vision' : provider === 'elevenlabs' ? 'Multi-Lingual' : 'Flash 1.5'}</span>
                  </div>
               </div>
               <button 
                  onClick={() => handleResetProvider(provider)}
                  className="p-2.5 text-slate-500 hover:text-blue-400 bg-white/5 hover:bg-blue-500/10 rounded-lg transition-all border border-white/5 hover:border-blue-500/20"
                  title="Reset status for all keys of this provider"
               >
                  <RefreshCw size={14} className={actionLoading ? 'animate-spin' : ''} />
               </button>
            </div>
         ))}
      </div>

      {/* Keys Table */}
      <div className="card-pro overflow-hidden border border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 border-b border-white/5">
                <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Service Identity</th>
                <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Platform</th>
                <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Access Token</th>
                <th className="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Rotation Status</th>
                <th className="px-8 py-5 text-right text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {keys.map((key) => (
                <tr key={key.id} className="group hover:bg-white/[0.02] transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-white tracking-tight">{key.name}</span>
                      <span className="text-[10px] text-slate-600 font-medium truncate max-w-[180px]">
                        {key.description || 'No operational notes'}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
                      {key.provider}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <code className="text-xs font-mono text-slate-500 bg-black/40 px-3 py-1.5 rounded-md border border-white/5">
                        {visibleKeys[key.id] ? key.key_value : "••••••••••••••••••••"}
                      </code>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                           onClick={() => toggleKeyVisibility(key.id)}
                           className="p-1.5 text-slate-500 hover:text-white transition-colors"
                        >
                           {visibleKeys[key.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button 
                           onClick={() => handleCopy(key.key_value, key.id)}
                           className="p-1.5 text-slate-500 hover:text-blue-400 transition-colors"
                        >
                           {copiedId === key.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`text-[9px] font-bold uppercase tracking-[0.15em] px-3 py-1 rounded-md border ${getStatusColor(key.status)}`}>
                      {key.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                        <button 
                           onClick={() => handleToggleStatus(key.id)} 
                           className={`p-2.5 rounded-lg transition-all border ${key.status === 'active' ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20 hover:bg-emerald-400/20' : 'text-slate-500 bg-white/5 border-transparent hover:text-white hover:bg-white/10'}`}
                           title={key.status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                           <Power size={14} />
                        </button>
                       <button onClick={() => handleOpenEdit(key)} className="p-2.5 text-slate-500 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all border border-transparent hover:border-white/10">
                          <Edit3 size={14} />
                       </button>
                       <button onClick={() => handleDelete(key.id)} className="p-2.5 text-slate-500 hover:text-rose-400 bg-white/5 hover:bg-rose-500/10 rounded-lg transition-all border border-transparent hover:border-rose-500/10">
                          <Trash2 size={14} />
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {keys.length === 0 && (
          <div className="py-24 text-center opacity-30 select-none">
             <Layers size={40} className="mx-auto mb-4 text-slate-500" />
             <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400">Registry Is Empty</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/80 backdrop-blur-xl" 
               onClick={() => !actionLoading && setShowAddModal(false)}
            />
            <motion.div 
               initial={{ scale: 0.95, opacity: 0, y: 20 }}
               animate={{ scale: 1, opacity: 1, y: 0 }}
               exit={{ scale: 0.95, opacity: 0, y: 20 }}
               className="relative card-pro w-full max-w-lg p-12 space-y-10 border border-white/10 shadow-2xl"
            >
               <div className="flex justify-between items-center">
                  <div className="space-y-1">
                     <h3 className="text-xl font-bold text-white tracking-tight">{editingKey ? 'Update Credentials' : 'Register Service'}</h3>
                     <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Protocol Intelligence Bridge</p>
                  </div>
                  {!actionLoading && (
                    <button onClick={() => setShowAddModal(false)} className="p-2 text-slate-500 hover:text-white transition-colors">
                       <X size={20} />
                    </button>
                  )}
               </div>

               <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="space-y-2.5">
                     <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Identity Tag</label>
                     <input 
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="input-pro h-14 px-6 text-sm"
                        placeholder="e.g. Master Cluster - Node 01"
                        disabled={actionLoading}
                     />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-6">
                     <div className="space-y-2.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Platform</label>
                        <select 
                           value={formData.provider}
                           onChange={(e) => setFormData({...formData, provider: e.target.value})}
                           className="input-pro h-14 px-6 w-full text-sm appearance-none cursor-pointer"
                           disabled={actionLoading}
                        >
                           <option value="openai">OpenAI</option>
                           <option value="gemini">Gemini Pro</option>
                           <option value="elevenlabs">ElevenLabs</option>
                        </select>
                     </div>
                     <div className="space-y-2.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Status</label>
                        <select 
                           value={formData.status || 'active'}
                           onChange={(e) => setFormData({...formData, status: e.target.value})}
                           className="input-pro h-14 px-6 w-full text-sm appearance-none cursor-pointer"
                           disabled={actionLoading}
                        >
                           <option value="active">Active</option>
                           <option value="inactive">Inactive</option>
                        </select>
                     </div>
                     <div className="space-y-2.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Token Secret</label>
                        <input 
                           required={!editingKey}
                           value={formData.key_value}
                           onChange={(e) => setFormData({...formData, key_value: e.target.value})}
                           type="password"
                           className="input-pro h-14 px-6 font-mono text-sm"
                           placeholder="••••••••••••••••"
                           disabled={actionLoading}
                        />
                     </div>
                  </div>

                  <div className="space-y-2.5">
                     <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Governance Notes</label>
                     <textarea 
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        className="input-pro min-h-[100px] resize-none p-6 text-sm leading-relaxed"
                        placeholder="Define operational boundaries or ownership..."
                        disabled={actionLoading}
                     />
                  </div>

                  <button 
                     type="submit" 
                     className="btn-pro btn-pro-primary w-full h-14 uppercase tracking-[0.3em] text-[11px] font-bold flex items-center justify-center gap-3 disabled:opacity-50"
                     disabled={actionLoading}
                  >
                     {actionLoading ? <Loader2 className="animate-spin" size={18} /> : (editingKey ? <Save size={18} /> : <Plus size={18} />)}
                     {editingKey ? 'Commit Updates' : 'Authorize Integration'}
                  </button>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default APIKeyManager;
