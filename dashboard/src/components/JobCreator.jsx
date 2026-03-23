import React, { useState } from 'react';
import { Sparkles, MapPin, Layers, Send, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const JobCreator = ({ onJobCreated }) => {
  const [place, setPlace] = useState('');
  const [mode, setMode] = useState('tourist');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('place', place);
      formData.append('mode', mode);

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE}/generate`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPlace('');
      if (onJobCreated) onJobCreated(response.data);
    } catch (err) {
      console.error('Error creating job:', err);
      alert('Failed to connect to backend. Check if it is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.4 }}
      className="glass-card"
    >
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-inner">
          <Sparkles className="text-indigo-400 w-6 h-6" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-xl font-bold tracking-tight text-white leading-none">AR Scene Deployer</h2>
          <span className="text-[10px] text-text-secondary font-medium tracking-widest uppercase mt-1">Spatial Marker Deployment</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-[11px] text-text-secondary uppercase font-semibold tracking-wider flex items-center gap-2 ml-1">
            <MapPin size={12} className="text-slate-400" /> Geospatial Focus
          </label>
          <input
            type="text"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="Search coordinates or location..."
            className="input-vortex h-14"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-[11px] text-text-secondary uppercase font-semibold tracking-wider flex items-center gap-2 ml-1">
            <Layers size={12} className="text-indigo-400" /> Archetype Mode
          </label>
          <div className="relative">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="input-vortex h-14 appearance-none cursor-pointer"
            >
              <option value="tourist">Exploration Guide (Tourist)</option>
              <option value="student">Scholarly Deep-Dive (Student)</option>
              <option value="child">Enchanted Narrative (Child)</option>
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-secondary">
              <Layers size={16} />
            </div>
          </div>
        </div>

        <button 
          type="submit" 
          disabled={loading || !place}
          className="btn-primary w-full h-14 flex items-center justify-center gap-3 mt-4"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-black" />
          ) : (
            <>
              <Send size={18} />
              <span>DEPLOY AR SCENE</span>
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
};

export default JobCreator;
