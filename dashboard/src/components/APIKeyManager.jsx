import React, { useState, useEffect } from 'react';
import { 
  Key, Shield, Plus, Trash2, Edit3, Eye, EyeOff, 
  Save, X, CheckCircle, AlertCircle, Loader2, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const APIKeyManager = () => {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [formData, setFormData] = useState({ name: '', key_value: '', description: '' });
  const [visibleKeys, setVisibleKeys] = useState({});
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchKeys();
  }, []);

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/admin/api-keys`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setKeys(response.data);
    } catch (err) {
      console.error('Failed to fetch API keys:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleKeyVisibility = (id) => {
    setVisibleKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenAdd = () => {
    setEditingKey(null);
    setFormData({ name: '', key_value: '', description: '' });
    setShowAddModal(true);
  };

  const handleOpenEdit = (key) => {
    setEditingKey(key);
    setFormData({ name: key.name, key_value: '', description: key.description || '' });
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (editingKey) {
        await axios.put(`${API_BASE}/admin/api-keys/${editingKey.id}`, formData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_BASE}/admin/api-keys`, formData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      setShowAddModal(false);
      fetchKeys();
    } catch (err) {
      alert('Action failed: ' + (err.response?.data?.detail || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this key?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE}/admin/api-keys/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchKeys();
    } catch (err) {
      alert('Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <Loader2 className="animate-spin text-indigo-400" size={32} />
        <p className="text-text-secondary font-bold tracking-widest text-xs uppercase">Deciphering Key Vault...</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8 max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-400/10 rounded-2xl border border-emerald-400/20">
            <Key size={28} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-3xl font-black text-white tracking-tighter">API KEY VAULT</h2>
            <p className="text-text-secondary text-[10px] font-bold tracking-widest uppercase opacity-60">Secure Credential Management</p>
          </div>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleOpenAdd}
          className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-500/20"
        >
          <Plus size={18} />
          ADD NEW KEY
        </motion.button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {keys.length === 0 ? (
          <div className="col-span-full glass-panel p-12 text-center space-y-4">
             <Info className="mx-auto text-text-secondary" size={48} />
             <p className="text-text-secondary font-medium">No API keys found in the vault. Add one to get started.</p>
          </div>
        ) : (
          keys.map((key) => (
            <motion.div 
              key={key.id}
              layout
              className="glass-panel p-6 space-y-4 relative group overflow-hidden border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h4 className="text-white font-bold tracking-tight text-lg">{key.name}</h4>
                  <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest leading-none">
                    Last Updated: {new Date(key.updated_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleOpenEdit(key)} className="text-text-secondary hover:text-white transition-colors">
                    <Edit3 size={16} />
                  </button>
                  <button onClick={() => handleDelete(key.id)} className="text-text-secondary hover:text-red-400 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest opacity-50">Secret Key</label>
                <div className="relative">
                  <input 
                    type={visibleKeys[key.id] ? "text" : "password"}
                    readOnly
                    value={key.key_value}
                    className="w-full bg-black/40 border border-white/5 rounded-lg px-4 py-2.5 text-xs text-indigo-300 font-mono"
                  />
                  {/* Note: value is masked by backend when listing, so visibleKeys here only shows the masked value. 
                      Proper "show" functionality would need a separate endpoint or returning full value.
                      For now, we'll keep it masked for security. */}
                </div>
              </div>

              {key.description && (
                <div className="pt-2">
                  <p className="text-xs text-text-secondary italic">"{key.description}"</p>
                </div>
              )}

              {/* Holographic accent */}
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/10 transition-colors" />
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg glass-panel p-8 shadow-2xl border-white/10"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-400/10 rounded-lg">
                    <Plus className="text-indigo-400" size={20} />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    {editingKey ? 'EDIT SECURE KEY' : 'REGISTER NEW KEY'}
                  </h3>
                </div>
                <button onClick={() => setShowAddModal(false)} className="text-text-secondary hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider ml-1">Key Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g. OpenAI Master"
                    className="input-vortex h-12 bg-white/[0.03]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider ml-1">Key Value</label>
                  <input 
                    required={!editingKey}
                    value={formData.key_value}
                    onChange={(e) => setFormData({...formData, key_value: e.target.value})}
                    placeholder={editingKey ? "Leave blank to keep current" : "sk-..."}
                    type="password"
                    className="input-vortex h-12 bg-white/[0.03] font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] text-slate-400 uppercase font-semibold tracking-wider ml-1">Description</label>
                  <textarea 
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Briefly describe what this key is used for..."
                    className="input-vortex h-24 bg-white/[0.03] pt-3 resize-none"
                  />
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 h-12 rounded-xl font-bold text-xs tracking-widest uppercase border border-white/5 hover:bg-white/5 text-slate-400 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={actionLoading}
                    className="flex-1 h-12 rounded-xl font-bold text-xs tracking-widest uppercase bg-indigo-500 hover:bg-indigo-600 text-white transition-all flex items-center justify-center gap-2"
                  >
                    {actionLoading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    {editingKey ? 'Update Key' : 'Store Key'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default APIKeyManager;
