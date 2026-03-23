import React, { useState, useEffect } from 'react';
import { Upload, Box, RefreshCw, Trash2, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:8000';

const SpatialAssetManager = () => {
  const [assets, setAssets] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/admin/assets`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setAssets(response.data);
    } catch (err) {
      console.error('Failed to fetch assets', err);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.glb') && !file.name.endsWith('.usdz')) {
      setError('Invalid format. Only .glb and .usdz are supported.');
      setTimeout(() => setError(null), 3000);
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccess(false);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/admin/assets/upload`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setSuccess(true);
      fetchAssets();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed');
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsUploading(false);
      event.target.value = null; // reset input
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tighter mb-1 relative inline-block">
            SPATIAL ASSETS<span className="text-indigo-400">.manager</span>
          </h2>
          <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">
            Manage 3D Holograms and AR Markers
          </p>
        </div>
        
        <button 
          onClick={fetchAssets}
          className="btn-secondary h-10 px-4 text-[10px]"
        >
          <RefreshCw size={14} className="mr-2" /> Sync Grid
        </button>
      </div>

      <div className="glass-panel p-6 border-l-2 border-l-indigo-400">
        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-white/10 border-dashed rounded-xl cursor-pointer bg-black/20 hover:bg-white/5 transition-colors group">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <Upload className="w-8 h-8 mb-3 text-indigo-400 group-hover:scale-110 transition-transform duration-300" />
            <p className="mb-2 text-sm text-white font-bold tracking-tight">
              <span className="font-semibold">Click to deploy an asset</span> or drag and drop
            </p>
            <p className="text-xs text-text-secondary tracking-widest uppercase font-bold">.GLB or .USDZ (Max 50MB)</p>
          </div>
          <input 
            type="file" 
            className="hidden" 
            accept=".glb,.usdz" 
            onChange={handleFileUpload}
            disabled={isUploading}
          />
        </label>
        
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400">
              <AlertTriangle size={16} />
              <span className="text-xs font-bold">{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-3 text-green-400">
              <CheckCircle size={16} />
              <span className="text-xs font-bold">Asset deployed to the Narrative Grid successfully.</span>
            </motion.div>
          )}
          {isUploading && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-4 p-3 glass-panel rounded-xl flex items-center gap-3 justify-center">
              <RefreshCw size={16} className="animate-spin text-indigo-400" />
              <span className="text-xs font-bold text-white tracking-widest uppercase">Uploading to Vertex Nodes...</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 mt-8">
        {assets.map((asset, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-panel overflow-hidden border border-white/5 hover:border-indigo-400/30 transition-colors group cursor-pointer relative"
          >
            <div className="absolute top-2 right-2 p-1.5 bg-black/60 rounded border border-white/10 backdrop-blur-md z-10">
              <Box size={12} className="text-indigo-400" />
            </div>
            
            <div className="h-32 bg-gradient-to-br from-black to-blue-900/20 relative flex items-center justify-center">
              {/* Fallback pattern for 3D model */}
              <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent" style={{ backgroundSize: '10px 10px', backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)' }} />
              <Box size={40} className="text-white/20 group-hover:scale-110 group-hover:text-indigo-400/40 transition-all duration-500" />
            </div>
            
            <div className="p-4 border-t border-white/5">
              <h3 className="text-xs font-bold text-white truncate" title={asset.name}>{asset.name}</h3>
              <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-1">
                {(asset.size / (1024 * 1024)).toFixed(2)} MB • {asset.name.split('.').pop()}
              </p>
            </div>
          </motion.div>
        ))}
        {assets.length === 0 && !isUploading && (
           <div className="col-span-full py-12 flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-xl">
              <Box size={32} className="text-white/10 mb-3" />
              <p className="text-xs font-bold text-text-secondary uppercase tracking-widest">No Spatial Assets Deployed</p>
           </div>
        )}
      </div>
    </div>
  );
};

export default SpatialAssetManager;
