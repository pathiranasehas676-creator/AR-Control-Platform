import React, { useState, useEffect } from 'react';
import { Shield, Key, Sliders, Save, Globe, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const ConfigField = ({ label, icon: Icon, value, onChange, type = "text", placeholder }) => {
  const [show, setShow] = useState(type !== "password");
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 mb-1 ml-1">
        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/40" />
        <label className="text-[9px] text-white/30 uppercase font-black tracking-[0.2em]">{label}</label>
      </div>
      <div className="relative group">
        <input 
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-vortex h-14 pr-14 text-xs font-medium bg-black/40 border-white/5 group-hover:border-indigo-500/20 transition-all"
        />
        <div className="absolute inset-y-0 left-0 w-1 bg-transparent group-focus-within:bg-indigo-500 rounded-l-lg transition-all" />
        {type === "password" && (
          <button 
            onClick={() => setShow(!show)}
            className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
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
      className="max-w-5xl mx-auto space-y-10"
    >
      <div className="flex items-center gap-6 px-4">
        <div className="w-16 h-16 bg-white/5 rounded-[24px] border border-white/10 flex items-center justify-center neon-glow-indigo">
          <Sliders size={32} className="text-white" />
        </div>
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">Core Logic</h2>
          <p className="text-[10px] text-indigo-400 font-black tracking-[0.4em] uppercase mt-2">Neural Base-Sync • Revision 9</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-4">
        <div className="glass-panel p-10 space-y-10 relative overflow-hidden group">
          <div className="flex items-center gap-4 border-b border-white/5 pb-6">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <Shield size={20} className="text-indigo-400" />
            </div>
            <h3 className="font-black text-white tracking-tighter uppercase text-xl">Uplink Protocols</h3>
          </div>
          
          <div className="space-y-8">
            <ConfigField 
              label="Neural Master Hash" 
              icon={Key} 
              type="password"
              value={config.openai_key} 
              onChange={(v) => setConfig({...config, openai_key: v})}
              placeholder="sk-..."
            />
            <ConfigField 
              label="Vocal Frequency Key" 
              icon={Key} 
              type="password"
              value={config.elevenlabs_key} 
              onChange={(v) => setConfig({...config, elevenlabs_key: v})}
              placeholder="xi-..."
            />
            <ConfigField 
              label="Narrator Identity" 
              icon={Sliders} 
              value={config.voice_id} 
              onChange={(v) => setConfig({...config, voice_id: v})}
              placeholder="21m00..."
            />
          </div>
        </div>

        <div className="glass-panel p-10 space-y-10 relative overflow-hidden group">
          <div className="flex items-center gap-4 border-b border-white/5 pb-6">
            <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
              <Globe size={20} className="text-purple-400" />
            </div>
            <h3 className="font-black text-white tracking-tighter uppercase text-xl">Scene Matrix</h3>
          </div>
          
          <div className="space-y-8">
            <ConfigField 
              label="Neural Linguistic Mode" 
              icon={Globe} 
              value={config.language} 
              onChange={(v) => setConfig({...config, language: v})}
            />
            <div className="space-y-3">
              <div className="flex items-center gap-3 mb-1 ml-1">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500/40" />
                <label className="text-[9px] text-white/30 uppercase font-black tracking-[0.2em]">Spatial Fidelity</label>
              </div>
              <div className="relative">
                <select 
                  value={config.ar_quality}
                  onChange={(e) => setConfig({...config, ar_quality: e.target.value})}
                  className="input-vortex h-14 text-xs font-black tracking-widest bg-black/40 border-white/5 appearance-none uppercase"
                >
                  <option value="Low">Low Density</option>
                  <option value="Medium">Standard Plane</option>
                  <option value="High">Hyper-Spatial</option>
                  <option value="Ultra">God-Protocol</option>
                </select>
                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
                  <Sliders size={14} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-16 flex justify-end px-4">
        <motion.button 
          whileHover={{ y: -4, boxShadow: '0 20px 40px -10px rgba(99, 102, 241, 0.4)' }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          disabled={saving}
          className="btn-primary group !w-72 h-16 flex items-center justify-center gap-4 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-[1.5s]" />
          <Save size={20} />
          <span className="font-black tracking-[0.25em] uppercase text-xs">Commit Sequence</span>
        </motion.button>
      </div>
    </motion.div>
  );
};

export default CoreConfig;
