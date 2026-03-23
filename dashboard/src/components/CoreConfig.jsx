import React, { useState, useEffect } from 'react';
import { Shield, Key, Sliders, Save, Globe, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const ConfigField = ({ label, icon: Icon, value, onChange, type = "text", placeholder }) => {
  const [show, setShow] = useState(type !== "password");
  
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-1">
        <Icon size={14} className="text-indigo-400/60" />
        <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">{label}</label>
      </div>
      <div className="relative group">
        <input 
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-vortex h-12 pr-12 text-sm bg-white/[0.02]"
        />
        {type === "password" && (
          <button 
            onClick={() => setShow(!show)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-indigo-400 transition-colors"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
};

const CoreConfig = () => {
  const [config, setConfig] = useState({
    openai_key: '',
    elevenlabs_key: '',
    voice_id: '21m00Tcm4TlvDq8ikWAM',
    language: 'English',
    ar_quality: 'High'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/admin/config`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setConfig(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Config fetch error:', err);
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/admin/config`, config, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      alert('Configuration Uplink SUCCESS!');
    } catch (err) {
      alert('Configuration Uplink FAILED.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] shadow-[0_0_15px_rgba(255,255,255,0.05)] animate-pulse">Synchronizing Neural Config...</div>;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-indigo-400/10 rounded-2xl border border-indigo-400/20">
          <Settings size={28} className="text-indigo-400" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-white tracking-tighter">CORE CONFIG</h2>
          <p className="text-text-secondary text-[10px] font-bold tracking-widest uppercase opacity-60">System-wide Parameters & Neural Uplink</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="glass-panel p-8 space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Key size={120} />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Shield size={18} className="text-indigo-400" />
            <h3 className="font-black text-white tracking-tight">API CREDENTIALS</h3>
          </div>
          
          <ConfigField 
            label="OpenAI Master Key" 
            icon={Key} 
            type="password"
            value={config.openai_key} 
            onChange={(v) => setConfig({...config, openai_key: v})}
            placeholder="sk-..."
          />
          <ConfigField 
            label="ElevenLabs Voice Key" 
            icon={Key} 
            type="password"
            value={config.elevenlabs_key} 
            onChange={(v) => setConfig({...config, elevenlabs_key: v})}
            placeholder="xi-..."
          />
          <ConfigField 
            label="System Voice ID" 
            icon={Sliders} 
            value={config.voice_id} 
            onChange={(v) => setConfig({...config, voice_id: v})}
            placeholder="21m00..."
          />
        </div>

        <div className="glass-panel p-8 space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Globe size={120} />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Sliders size={18} className="text-purple-400" />
            <h3 className="font-black text-white tracking-tight">SYSTEM PREFERENCES</h3>
          </div>
          
          <ConfigField 
            label="Default AI Language" 
            icon={Globe} 
            value={config.language} 
            onChange={(v) => setConfig({...config, language: v})}
          />
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Sliders size={14} className="text-indigo-400/60" />
              <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">AR Output Quality</label>
            </div>
            <select 
              value={config.ar_quality}
              onChange={(e) => setConfig({...config, ar_quality: e.target.value})}
              className="input-vortex h-12 text-sm bg-white/[0.02] appearance-none"
            >
              <option value="Low">Low (Fast Performance)</option>
              <option value="Medium">Medium (Balanced)</option>
              <option value="High">High (God-Tier Graphics)</option>
              <option value="Ultra">Ultra (Experimental)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-12 flex justify-end">
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          disabled={saving}
          className="btn-primary group !w-64 h-14 flex items-center justify-center gap-3 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-400/0 via-white/10 to-indigo-400/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          <Save size={18} />
          <span className="font-bold tracking-widest uppercase text-xs">Commit Changes</span>
        </motion.button>
      </div>
    </motion.div>
  );
};

export default CoreConfig;
