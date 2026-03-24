import React, { useState } from 'react';
import { 
  Sparkles, MapPin, Layers, Send, Loader2, Cpu, Globe, 
  CheckCircle, Navigation, Image, Radio, ChevronDown, ChevronUp,
  Crosshair, ScanLine, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const PLACES = ['Sigiriya', 'Polonnaruwa', 'Kandy', 'Anuradhapura', 'Galle', 'Dambulla'];
const TRIGGER_TYPES = [
  { value: 'none',  label: 'No Trigger',    icon: Radio,      desc: 'Manual dispatch only' },
  { value: 'gps',   label: 'GPS Geofence',  icon: Navigation, desc: 'Auto-trigger on location arrival' },
  { value: 'image', label: 'Image Marker',  icon: ScanLine,   desc: 'Trigger via image recognition' },
];

const JobCreator = ({ onJobCreated }) => {
  const [place, setPlace]               = useState('');
  const [mode, setMode]                 = useState('tourist');
  const [language, setLanguage]         = useState('english');
  const [triggerType, setTriggerType]   = useState('none');
  const [gpsLat, setGpsLat]             = useState('');
  const [gpsLon, setGpsLon]             = useState('');
  const [gpsRadius, setGpsRadius]       = useState('100');
  const [imageMarkerId, setImageMarkerId] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [success, setSuccess]           = useState(false);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

  // Auto-fill GPS coords when a known place is selected
  const GPS_PRESETS = {
    Sigiriya:     { lat: '7.9573', lon: '80.7600' },
    Polonnaruwa:  { lat: '7.9404', lon: '81.0006' },
    Kandy:        { lat: '7.2906', lon: '80.6337' },
    Anuradhapura: { lat: '8.3114', lon: '80.4037' },
    Galle:        { lat: '6.0535', lon: '80.2210' },
    Dambulla:     { lat: '7.8567', lon: '80.6492' },
  };

  const handlePlaceSelect = (p) => {
    setPlace(p);
    if (triggerType === 'gps' && GPS_PRESETS[p]) {
      setGpsLat(GPS_PRESETS[p].lat);
      setGpsLon(GPS_PRESETS[p].lon);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    setError('');

    try {
      const formData = new FormData();
      formData.append('place', place);
      formData.append('mode', mode);
      formData.append('language', language);
      formData.append('trigger_type', triggerType);
      if (triggerType === 'gps') {
        if (gpsLat) formData.append('gps_lat', gpsLat);
        if (gpsLon) formData.append('gps_lon', gpsLon);
        formData.append('gps_radius', gpsRadius || '100');
      }
      if (triggerType === 'image' && imageMarkerId) {
        formData.append('image_marker_id', imageMarkerId);
      }

      const response = await axios.post('/generate-live', formData);

      setSuccess(true);
      setPlace('');
      setTimeout(() => {
        if (onJobCreated) onJobCreated(response.data);
        setSuccess(false);
      }, 1800);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Dispatch failed. Check backend.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-pro p-8 animate-in relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Sparkles size={120} />
      </div>

      <div className="flex items-center gap-4 mb-8 relative z-10">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shadow-inner">
          <Cpu size={24} className="text-blue-400" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-lg font-bold text-white tracking-tight leading-none uppercase">Job Dispatcher</h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
            <Globe size={10} className="text-emerald-400" />
            AR Protocol v4 • Ready
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 relative z-10">

        {/* Place Selection — grid of chips */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Spatial Node</label>
            {place && <span className="text-[9px] text-blue-400 font-bold uppercase ring-1 ring-blue-500/20 px-1.5 py-0.5 rounded">Validated</span>}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PLACES.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => handlePlaceSelect(p)}
                className={`h-9 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all ${
                  place === p
                    ? 'bg-blue-500/20 border-blue-500/40 text-blue-300 shadow-[0_0_12px_rgba(59,130,246,0.2)]'
                    : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Mode */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest px-1">Archetype</label>
          <div className="relative group">
            <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-blue-400 transition-colors" size={16} />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="input-pro pl-12 h-12 text-sm appearance-none cursor-pointer"
            >
              <option value="tourist">Exploration (Standard)</option>
              <option value="student">Academic (High-Density)</option>
              <option value="child">Creative (Simplified)</option>
            </select>
          </div>
        </div>

        {/* Language */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest px-1">Language</label>
          <div className="grid grid-cols-3 gap-2">
            {[['english','🇬🇧 EN'],['sinhala','🇱🇰 SI'],['tamil','🇮🇳 TA']].map(([v,lbl]) => (
              <button
                key={v}
                type="button"
                onClick={() => setLanguage(v)}
                className={`h-9 rounded-xl text-[11px] font-bold border transition-all ${
                  language === v
                    ? 'bg-violet-500/20 border-violet-500/40 text-violet-300'
                    : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* AR Trigger — advanced section */}
        <div className="border border-white/5 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between px-4 py-3 bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Crosshair size={14} className={`${triggerType !== 'none' ? 'text-amber-400' : 'text-slate-500'}`} />
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">AR Trigger</span>
              {triggerType !== 'none' && (
                <span className="text-[9px] font-bold uppercase text-amber-400 ring-1 ring-amber-400/30 px-1.5 py-0.5 rounded">
                  {triggerType.toUpperCase()} Active
                </span>
              )}
            </div>
            {showAdvanced ? <ChevronUp size={14} className="text-slate-600" /> : <ChevronDown size={14} className="text-slate-600" />}
          </button>

          <AnimatePresence>
            {showAdvanced && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="p-4 space-y-4 border-t border-white/5">
                  {/* Trigger Type Selector */}
                  <div className="grid grid-cols-3 gap-2">
                    {TRIGGER_TYPES.map(({ value, label, icon: Icon, desc }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTriggerType(value)}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all ${
                          triggerType === value
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
                        }`}
                      >
                        <Icon size={16} />
                        <span className="text-[10px] font-bold uppercase tracking-wider leading-none">{label}</span>
                        <span className="text-[8px] text-slate-600 leading-tight">{desc}</span>
                      </button>
                    ))}
                  </div>

                  {/* GPS Fields */}
                  <AnimatePresence>
                    {triggerType === 'gps' && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-1">Latitude</label>
                            <input
                              type="number"
                              step="0.0001"
                              value={gpsLat}
                              onChange={(e) => setGpsLat(e.target.value)}
                              placeholder="7.9573"
                              className="input-pro h-10 text-xs mt-1"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-1">Longitude</label>
                            <input
                              type="number"
                              step="0.0001"
                              value={gpsLon}
                              onChange={(e) => setGpsLon(e.target.value)}
                              placeholder="80.7600"
                              className="input-pro h-10 text-xs mt-1"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-1">Radius (metres)</label>
                          <input
                            type="number"
                            value={gpsRadius}
                            onChange={(e) => setGpsRadius(e.target.value)}
                            placeholder="100"
                            min="10"
                            max="5000"
                            className="input-pro h-10 text-xs mt-1 w-full"
                          />
                        </div>
                        <p className="text-[9px] text-slate-600 px-1">GPS auto-trigger: AR loads when Unity user enters this geofence.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Image Marker Fields */}
                  <AnimatePresence>
                    {triggerType === 'image' && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-1">Image Marker ID</label>
                          <div className="relative mt-1">
                            <ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={14} />
                            <input
                              type="text"
                              value={imageMarkerId}
                              onChange={(e) => setImageMarkerId(e.target.value)}
                              placeholder="e.g. sigiriya_rock_marker_01"
                              className="input-pro pl-9 h-10 text-xs"
                            />
                          </div>
                          <p className="text-[9px] text-slate-600 px-1 mt-1">Must match the AR tracking image reference name in Unity.</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error display */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 text-rose-400 text-[11px] bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3"
            >
              <X size={14} className="shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || !place || success}
          className={`btn-pro btn-pro-primary w-full h-14 uppercase tracking-[0.2em] text-[11px] font-bold transition-all relative overflow-hidden ${success ? 'bg-emerald-500/80 border-emerald-400/50' : ''}`}
        >
          {loading ? (
            <div className="flex items-center gap-3"><Loader2 className="w-5 h-5 animate-spin" /><span>Synchronizing...</span></div>
          ) : success ? (
            <div className="flex items-center gap-3 animate-in fade-in zoom-in"><CheckCircle size={18} /><span>Dispatch Confirmed</span></div>
          ) : (
            <div className="flex items-center gap-3">
              <Send size={14} className={place ? 'animate-bounce' : ''} />
              <span>Initiate Dispatch</span>
              {triggerType !== 'none' && <span className="text-amber-300 text-[9px] ml-1">+ {triggerType.toUpperCase()}</span>}
            </div>
          )}
        </button>

        <p className="text-[9px] text-slate-600 font-bold uppercase tracking-widest text-center">
          End-to-End Encrypted • Node: Alpha-7
        </p>
      </form>
    </div>
  );
};

export default JobCreator;
