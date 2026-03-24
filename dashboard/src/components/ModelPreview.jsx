import React, { useEffect } from 'react';
import '@google/model-viewer';

const ModelPreview = ({ src, alt = "3D Asset Preview", className = "" }) => {
  // src is likely a relative path from the backend, e.g., /static/models/sigiriya.glb
  // We need to ensure it's a full URL to the backend if needed, or if served from the same origin.
  const modelUrl = src.startsWith('http') ? src : `${window.location.protocol}//${window.location.hostname}:8000${src}`;

  return (
    <div className={`relative group w-full aspect-square bg-slate-900/50 rounded-2xl overflow-hidden border border-slate-700/50 backdrop-blur-sm ${className}`}>
      {/* Premium Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent pointer-events-none z-10" />
      
      <model-viewer
        src={modelUrl}
        alt={alt}
        auto-rotate
        camera-controls
        touch-action="pan-y"
        shadow-intensity="1"
        environment-image="neutral"
        exposure="1"
        ar
        ar-modes="webxr scene-viewer quick-look"
        loading="lazy"
        style={{ width: '100%', height: '100%', background: 'transparent' }}
        class="w-full h-full"
      >
        <div className="slot-poster absolute inset-0 flex items-center justify-center bg-slate-800 animate-pulse z-0" slot="poster">
          <div className="text-slate-500 font-medium text-sm">Loading 3D Experience...</div>
        </div>
      </model-viewer>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 right-4 flex gap-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="px-3 py-1 bg-blue-500/20 border border-blue-500/50 rounded-full text-[10px] text-blue-400 font-bold uppercase tracking-widest backdrop-blur-md">
          Live 3D
        </div>
      </div>
    </div>
  );
};

export default ModelPreview;
