import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useWebSocket } from '../hooks/useWebSocket';
import { BarChart2, TrendingUp, RefreshCw } from 'lucide-react';

/**
 * LiveChart — Pure SVG bar chart showing job activity for the last 7 days.
 * No third-party chart library needed. 
 * Auto-refreshes via WebSocket events.
 */
const LiveChart = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await axios.get('/admin/chart-data');
      setData(res.data);
    } catch {
      // silently ignore — chart just stays empty
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh on live events
  useWebSocket(useCallback((msg) => {
    if (msg.type === 'job_created' || msg.type === 'job_updated') {
      fetchData();
    }
  }, [fetchData]));

  useEffect(() => {
    fetchData();
    const iv = setInterval(fetchData, 60000);
    return () => clearInterval(iv);
  }, [fetchData]);

  if (!data || loading) {
    return (
      <div className="card-pro p-6 h-48 flex items-center justify-center">
        <div className="text-slate-600 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
          <RefreshCw size={14} className="animate-spin" />
          Loading Chart...
        </div>
      </div>
    );
  }

  const { labels, completed, failed, pending } = data;
  const maxVal = Math.max(...completed, ...failed, ...pending, 1);
  const chartH = 120;
  const barW   = 24;
  const gap    = 16;
  const n      = labels.length;
  const totalW = n * (barW * 3 + gap * 2 + 12);

  return (
    <div className="card-pro p-6 space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <BarChart2 size={16} className="text-blue-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-widest">Job Activity</h3>
          <span className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">Last 7 Days</span>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-bold uppercase">
          <span className="flex items-center gap-1.5 text-emerald-500"><span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" /> Completed</span>
          <span className="flex items-center gap-1.5 text-rose-500"><span className="w-2 h-2 rounded-sm bg-rose-500 inline-block" /> Failed</span>
          <span className="flex items-center gap-1.5 text-slate-500"><span className="w-2 h-2 rounded-sm bg-slate-600 inline-block" /> Pending</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg width="100%" viewBox={`0 0 ${Math.max(totalW, 400)} ${chartH + 28}`} preserveAspectRatio="xMidYMid meet">
          {labels.map((label, i) => {
            const x = i * (barW * 3 + gap * 2 + 12) + 4;
            const cH = (completed[i] / maxVal) * chartH;
            const fH = (failed[i]    / maxVal) * chartH;
            const pH = (pending[i]   / maxVal) * chartH;

            return (
              <g key={label}>
                {/* Completed bar */}
                <motion.rect
                  initial={{ height: 0, y: chartH }}
                  animate={{ height: cH, y: chartH - cH }}
                  transition={{ duration: 0.6, delay: i * 0.05, ease: 'easeOut' }}
                  x={x}
                  width={barW}
                  rx={3}
                  fill="rgba(16, 185, 129, 0.7)"
                />
                {/* Failed bar */}
                <motion.rect
                  initial={{ height: 0, y: chartH }}
                  animate={{ height: fH, y: chartH - fH }}
                  transition={{ duration: 0.6, delay: i * 0.05 + 0.05, ease: 'easeOut' }}
                  x={x + barW + 4}
                  width={barW}
                  rx={3}
                  fill="rgba(239, 68, 68, 0.6)"
                />
                {/* Pending bar */}
                <motion.rect
                  initial={{ height: 0, y: chartH }}
                  animate={{ height: pH, y: chartH - pH }}
                  transition={{ duration: 0.6, delay: i * 0.05 + 0.1, ease: 'easeOut' }}
                  x={x + (barW + 4) * 2}
                  width={barW}
                  rx={3}
                  fill="rgba(100, 116, 139, 0.5)"
                />
                {/* Day label */}
                <text
                  x={x + barW * 1.5 + 4}
                  y={chartH + 18}
                  textAnchor="middle"
                  fontSize="9"
                  fill="rgba(100,116,139,0.8)"
                  fontFamily="sans-serif"
                >
                  {label.slice(5)} {/* MM-DD */}
                </text>
              </g>
            );
          })}

          {/* Baseline */}
          <line x1="0" y1={chartH} x2={totalW} y2={chartH} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </svg>
      </div>

      {/* Summary row */}
      <div className="flex items-center gap-6 pt-2 border-t border-white/5">
        <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
          <TrendingUp size={12} />
          {completed.reduce((a, b) => a + b, 0)} Completed
        </div>
        <div className="text-[11px] font-bold text-rose-400">
          {failed.reduce((a, b) => a + b, 0)} Failed
        </div>
        <div className="text-[11px] font-bold text-slate-500">
          {pending.reduce((a, b) => a + b, 0)} Pending
        </div>
        <div className="ml-auto text-[10px] text-slate-600 font-mono">
          Auto-updates on live events
        </div>
      </div>
    </div>
  );
};

export default LiveChart;
