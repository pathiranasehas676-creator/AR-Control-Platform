import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, Users, Zap, CheckCircle, Globe, Send, Loader2,
  MapPin, Layers, Radio, Brain, Mic2, Sparkles, ArrowUpRight,
  Terminal, Clock, ChevronRight
} from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

// ─── Live Clock Component ───────────────────────────────────────────────────
const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="font-mono tabular-nums">
      {time.toLocaleTimeString('en-US', { hour12: false })}
    </span>
  );
};

// ─── Stat Card ──────────────────────────────────────────────────────────────
const QuickStat = ({ label, value, icon: Icon, colorClass, accent, delay, trend }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    className="glass-card group p-6 flex flex-col gap-4 cursor-default"
    style={{ borderTop: `2px solid ${accent}20` }}
  >
    <div className="flex items-start justify-between">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center border"
        style={{ background: `${accent}12`, borderColor: `${accent}25` }}
      >
        <Icon size={22} style={{ color: accent }} />
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${trend >= 0 ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'}`}>
          <ArrowUpRight size={10} className={trend < 0 ? 'rotate-90' : ''} />
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <div className="text-3xl font-bold text-white tracking-tight">{value}</div>
      <div className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest mt-1">{label}</div>
    </div>
  </motion.div>
);

// ─── SVG Arc Ring ──────────────────────────────────────────────────────────
const ArcRing = ({ percent, color, radius, strokeWidth, label, value }) => {
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={radius * 2 + strokeWidth * 2} height={radius * 2 + strokeWidth * 2} className="block">
        <circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          transform={`rotate(-90 ${radius + strokeWidth} ${radius + strokeWidth})`}
          style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
        />
        <text
          x={radius + strokeWidth}
          y={radius + strokeWidth + 6}
          textAnchor="middle"
          fill="white"
          fontSize="16"
          fontWeight="700"
          fontFamily="inherit"
        >{percent}%</text>
      </svg>
      <div className="text-[10px] font-semibold tracking-wider uppercase" style={{ color }}>{label}</div>
      <div className="text-[10px] text-text-secondary font-medium">{value}</div>
    </div>
  );
};

// ─── Activity Feed Item ─────────────────────────────────────────────────────
const FeedItem = ({ icon: Icon, label, detail, color, time, delay }) => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, duration: 0.4 }}
    className="flex items-start gap-4 py-3 border-b border-white/5 last:border-0 group"
  >
    <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
      <Icon size={14} style={{ color }} />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[13px] font-semibold text-white truncate">{label}</p>
      <p className="text-[11px] text-text-secondary font-medium mt-0.5">{detail}</p>
    </div>
    <span className="text-[10px] text-text-secondary font-medium shrink-0">{time}</span>
  </motion.div>
);

// ─── Recent Session Card ───────────────────────────────────────────────────
const SessionCard = ({ job, delay, onNavigate }) => {
  const modeColors = {
    tourist: '#818cf8',
    student: '#34d399',
    child: '#f472b6',
  };
  const color = modeColors[job.mode] || '#94a3b8';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.4 }}
      onClick={onNavigate}
      className="glass-card p-4 flex items-center gap-4 cursor-pointer hover:bg-white/[0.04] transition-all group"
    >
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
        <Globe size={18} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-bold text-white truncate capitalize">{job.place}</p>
        <p className="text-[10px] font-semibold uppercase tracking-widest capitalize mt-0.5" style={{ color }}>{job.mode} Mode</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-text-secondary font-medium">Completed</span>
        <ChevronRight size={14} className="text-text-secondary group-hover:text-white transition-colors" />
      </div>
    </motion.div>
  );
};

// ─── Main DashboardHome ────────────────────────────────────────────────────
const DashboardHome = ({ stats, onNavigateToTab }) => {
  const [place, setPlace] = useState('');
  const [mode, setMode] = useState('tourist');
  const [deploying, setDeploying] = useState(false);
  const [recentJobs, setRecentJobs] = useState([]);
  const [feedItems, setFeedItems] = useState([
    { icon: Radio, label: 'AR Sync Channel Active', detail: 'High-bandwidth uplink established', color: '#818cf8', time: 'Just now' },
    { icon: Brain, label: 'Neural Pipeline Ready', detail: 'Text generation engine online', color: '#34d399', time: '1m ago' },
    { icon: Mic2, label: 'Voice Synthesis Standby', detail: 'Audio pipeline awaiting input', color: '#f472b6', time: '2m ago' },
  ]);

  useEffect(() => {
    fetchRecentJobs();
  }, []);

  const fetchRecentJobs = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/jobs`, { headers: { Authorization: `Bearer ${token}` } });
      const arr = Array.isArray(res.data) ? res.data : (res.data.jobs || []);
      const completed = arr.filter(j => j.status === 'completed').slice(0, 3);
      setRecentJobs(completed);
    } catch (_) {}
  };

  const handleQuickDeploy = async (e) => {
    e.preventDefault();
    if (!place) return;
    setDeploying(true);
    try {
      const formData = new FormData();
      formData.append('place', place);
      formData.append('mode', mode);
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE}/generate`, formData, { headers: { Authorization: `Bearer ${token}` } });
      const newItem = { icon: Sparkles, label: `AR Scene Deployed — ${place}`, detail: `Mode: ${mode} | Processing...`, color: '#818cf8', time: 'Just now' };
      setFeedItems(prev => [newItem, ...prev.slice(0, 4)]);
      setPlace('');
      setTimeout(fetchRecentJobs, 2000);
    } catch (_) {
      alert('Deploy failed — check backend connection.');
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* ── Section 1: Hero Header ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between px-1"
      >
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">System Overview</h2>
          <p className="text-text-secondary text-sm font-medium mt-1">Real-time AR pipeline status and metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-400 bg-emerald-400/10 px-4 py-2 rounded-full border border-emerald-400/20 tracking-wide">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            All Systems Nominal
          </div>
          <div className="text-[11px] font-mono text-text-secondary bg-white/5 px-4 py-2 rounded-full border border-white/10 tracking-widest">
            <LiveClock />
          </div>
        </div>
      </motion.div>

      {/* ── Section 2: Stat Cards ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <QuickStat label="Total Jobs" value={stats.total} icon={Zap} colorClass="indigo" accent="#818cf8" delay={0.05} trend={12} />
        <QuickStat label="Active Streams" value={stats.active} icon={Activity} colorClass="purple" accent="#a78bfa" delay={0.1} />
        <QuickStat label="Completed" value={stats.completed} icon={CheckCircle} colorClass="emerald" accent="#34d399" delay={0.15} trend={8} />
        <QuickStat label="Authorized Agents" value={stats.users || 1} icon={Users} colorClass="slate" accent="#94a3b8" delay={0.2} />
      </div>

      {/* ── Section 3 + 4: Health Rings + Activity Feed ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* System Health Rings */}
        <div className="glass-panel p-8 space-y-6">
          <div>
            <h3 className="text-[11px] font-bold tracking-widest text-indigo-400 uppercase">System Health</h3>
            <p className="text-[11px] text-text-secondary mt-1">Live pipeline performance metrics</p>
          </div>
          <div className="flex items-center justify-around py-4">
            <ArcRing percent={94} color="#818cf8" radius={44} strokeWidth={7} label="Neural Buffer" value="Primary" />
            <ArcRing percent={85} color="#34d399" radius={36} strokeWidth={6} label="Voice Pipeline" value="Stable" />
            <ArcRing percent={62} color="#f472b6" radius={28} strokeWidth={5} label="Sync Latency" value="42ms" />
          </div>
          <div className="pt-4 border-t border-white/5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-text-secondary">
              <span>AR Core Engine</span>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400">Operational</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="glass-panel p-8 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-[11px] font-bold tracking-widest text-purple-400 uppercase">Live Activity</h3>
              <p className="text-[11px] text-text-secondary mt-1">Real-time event stream</p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-text-secondary">
              <Terminal size={12} />LIVE
              <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            </div>
          </div>
          <div className="flex-1 overflow-hidden">
            <AnimatePresence mode="popLayout">
              {feedItems.map((item, i) => (
                <FeedItem key={`${item.label}-${i}`} {...item} delay={i * 0.06} />
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Section 5 + 6: Quick Deploy + Recent Sessions ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Quick Deploy */}
        <div className="glass-panel p-8 space-y-6" style={{ borderLeft: '2px solid #818cf820' }}>
          <div>
            <h3 className="text-[11px] font-bold tracking-widest text-indigo-400 uppercase">Quick Deploy</h3>
            <p className="text-[11px] text-text-secondary mt-1">Launch a new AR scene instantly</p>
          </div>
          <form onSubmit={handleQuickDeploy} className="space-y-4">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <MapPin size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type="text"
                  value={place}
                  onChange={e => setPlace(e.target.value)}
                  placeholder="Location (e.g. Sigiriya)"
                  className="input-vortex h-12 pl-10 text-sm"
                  required
                />
              </div>
              <div className="relative">
                <select
                  value={mode}
                  onChange={e => setMode(e.target.value)}
                  className="input-vortex h-12 pr-8 text-sm appearance-none cursor-pointer"
                  style={{ width: '130px' }}
                >
                  <option value="tourist">Tourist</option>
                  <option value="student">Student</option>
                  <option value="child">Child</option>
                </select>
                <Layers size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
              </div>
            </div>
            <button
              type="submit"
              disabled={deploying || !place}
              className="btn-primary w-full h-12 flex items-center justify-center gap-2 text-sm font-semibold"
            >
              {deploying ? (
                <><Loader2 size={16} className="animate-spin" /> Deploying…</>
              ) : (
                <><Send size={16} /> Deploy AR Scene</>
              )}
            </button>
          </form>
        </div>

        {/* Recent AR Sessions */}
        <div className="glass-panel p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">Recent Sessions</h3>
              <p className="text-[11px] text-text-secondary mt-1">Last completed AR deployments</p>
            </div>
            <button
              onClick={() => onNavigateToTab && onNavigateToTab('pipelines')}
              className="text-[10px] font-semibold text-text-secondary hover:text-white transition-colors flex items-center gap-1 bg-white/5 px-3 py-1.5 rounded-full border border-white/5"
            >
              View All <ChevronRight size={10} />
            </button>
          </div>
          <div className="space-y-3">
            {recentJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                <Clock size={32} className="text-text-secondary opacity-30" />
                <p className="text-[11px] text-text-secondary font-medium">No completed sessions yet.<br />Deploy your first AR scene above.</p>
              </div>
            ) : (
              recentJobs.map((job, i) => (
                <SessionCard
                  key={job.id}
                  job={job}
                  delay={i * 0.08}
                  onNavigate={() => onNavigateToTab && onNavigateToTab('pipelines')}
                />
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DashboardHome;
