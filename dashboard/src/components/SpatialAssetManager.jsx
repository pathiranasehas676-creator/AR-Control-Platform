import React, { useState, useEffect } from 'react';
import { Upload, Box, RefreshCw, Trash2, CheckCircle, AlertTriangle, FileText, Globe } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import ModelPreview from './ModelPreview';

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
      console.error('Failed to fetch assets');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.glb') && !file.name.endsWith('.usdz')) {
      setError('Unsupported format. Please use .glb or .usdz');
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
      event.target.value = null;
    }
  };

  return (
    <div className="space-y-10 animate-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Terminal */}
        <div className="lg:col-span-1 space-y-6">
           <div className="card-pro p-8 space-y-6">
              <div className="flex items-center gap-4">
                 <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                    <Upload size={20} className="text-blue-400" />
                 </div>
                 <h3 className="text-sm font-bold text-white uppercase tracking-widest">Ingest Asset</h3>
              </div>

              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-white/5 border-dashed rounded-2xl cursor-pointer bg-white/[0.01] hover:bg-white/[0.03] transition-all group relative overflow-hidden">
                <div className="flex flex-col items-center justify-center space-y-3 relative z-10 text-center px-4">
                  <Box size={24} className="text-slate-600 group-hover:text-blue-400 transition-colors" />
                  <p className="text-xs text-slate-400 font-medium">
                    Drop spatial manifest or <span className="text-blue-400 font-bold">Browse</span>
                  </p>
                  <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">GLB / USDZ Supported</p>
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
                {isUploading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 text-[11px] font-bold text-blue-400 justify-center">
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Synchronizing with Storage...</span>
                  </motion.div>
                )}
                {success && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[11px] font-bold text-emerald-400 text-center">
                    Asset successfully archived.
                  </motion.div>
                )}
                {error && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[11px] font-bold text-rose-400 text-center">
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
           </div>
        </div>

        {/* Assets Grid */}
        <div className="lg:col-span-2 space-y-6">
           <div className="flex justify-between items-center px-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-[0.2em]">Spatial Archive</h3>
              <button onClick={fetchAssets} className="text-slate-500 hover:text-white transition-colors">
                 <RefreshCw size={16} />
              </button>
           </div>
           
           <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {assets.map((asset, i) => (
                <div key={i} className="card-pro group overflow-hidden">
                   <div className="aspect-square bg-slate-900 flex items-center justify-center border-b border-white/5 relative group-hover:bg-slate-950 transition-colors">
                      {asset.name.toLowerCase().endsWith('.glb') ? (
                        <ModelPreview src={asset.url} className="!border-none !bg-transparent" />
                      ) : (
                        <Box size={40} className="text-slate-700 group-hover:text-blue-500/40 transition-all group-hover:scale-110" />
                      )}
                      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                         <span className="badge-pro text-[9px] bg-slate-900 border-white/10 uppercase tracking-tighter">
                            {asset.name.split('.').pop()}
                         </span>
                      </div>
                   </div>
                   <div className="p-4 space-y-1">
                      <h4 className="text-[11px] font-bold text-white truncate" title={asset.name}>{asset.name}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">{(asset.size / (1024 * 1024)).toFixed(2)} MB</p>
                   </div>
                </div>
              ))}
              {assets.length === 0 && !isUploading && (
                <div className="col-span-full py-20 text-center space-y-4 opacity-30">
                   <Box size={40} className="mx-auto" />
                   <p className="text-xs font-bold uppercase tracking-widest">No assets in current sector</p>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default SpatialAssetManager;
