import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';
import { api } from '../utils/api';
import './Dashboard.css';

const COLORS = ['#4f8ef7','#7c5cfc','#3ecf8e','#f25c5c','#f5a623','#f7d060','#9198ad','#e8eaf0'];

export default function Dashboard({ showToast }) {
  const [summary,       setSummary]       = useState(null);
  const [cycleTime,     setCycleTime]     = useState({});
  const [throughput,    setThroughput]    = useState([]);
  const [repro,         setRepro]         = useState(null);
  const [mlflowRuns,    setMlflowRuns]    = useState([]);
  const [violations,    setViolations]    = useState([]);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [s, ct, tp, r, mr, v] = await Promise.all([
          api.getSummary(), api.getCycleTime(), api.getThroughput(),
          api.getReproducibility(), api.getMlflowRuns(), api.getViolations(),
        ]);
        setSummary(s.data);
        setCycleTime(ct.data);
        setThroughput(tp.data);
        setRepro(r.data);
        setMlflowRuns(mr.data);
        setViolations(v.data);
      } catch {
        showToast('Could not load dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  if (loading) return <div className="dash-loading">Loading dashboard…</div>;

  const colData = summary ? Object.entries(summary.by_column).map(([k, v]) => ({ name: k.replace('Backlogged-', ''), value: v })) : [];
  const outcomeData = summary ? Object.entries(summary.by_outcome).map(([k, v]) => ({ name: k, value: v })) : [];
  const ctData = Object.entries(cycleTime).map(([k, v]) => ({ name: k.replace('Backlogged-', 'BI'), avg: v.avg_hours }));

  return (
    <div className="dashboard">
      {/* KPI Row */}
      <div className="kpi-row">
        <KPI label="Total Cards"       value={summary?.total_cards ?? 0}  icon="🃏" />
        <KPI label="WIP Violations"    value={summary?.wip_violations_this_week ?? 0} icon="⚠️" sub="this week" color="var(--orange)" />
        <KPI label="MLflow Runs"       value={mlflowRuns.length}          icon="🔬" color="var(--accent)" />
        <KPI label="Reproducibility"   value={`${repro?.reproducibility_rate_percent ?? 0}%`} icon="♻️" color="var(--green)" />
        <KPI label="Experiments w/ Run" value={`${repro?.with_mlflow_run ?? 0}/${repro?.total_experiments ?? 0}`} icon="📊" />
      </div>

      <div className="dash-grid">
        {/* Cards per Column */}
        <div className="dash-card">
          <div className="dash-card-title">Cards per Column</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={colData} margin={{top:5, right:10, bottom:30, left:0}}>
              <XAxis dataKey="name" tick={{fontSize:10, fill:'#9198ad'}} angle={-30} textAnchor="end" />
              <YAxis tick={{fontSize:10, fill:'#9198ad'}} />
              <Tooltip contentStyle={{background:'#1a1e28', border:'1px solid #2a2f3d', borderRadius:6, fontSize:12}} />
              <Bar dataKey="value" radius={[4,4,0,0]}>
                {colData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Experiment Outcomes */}
        <div className="dash-card">
          <div className="dash-card-title">Experiment Outcomes</div>
          {outcomeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={outcomeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65} label={({name, value}) => `${name}: ${value}`} labelLine={false} fontSize={10}>
                  {outcomeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{background:'#1a1e28', border:'1px solid #2a2f3d', borderRadius:6, fontSize:12}} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="no-data">No completed experiments yet</div>}
        </div>

        {/* Throughput */}
        <div className="dash-card">
          <div className="dash-card-title">Experiment Throughput (per 2 weeks)</div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={throughput} margin={{top:5, right:10, bottom:20, left:0}}>
              <XAxis dataKey="period" tick={{fontSize:9, fill:'#9198ad'}} />
              <YAxis tick={{fontSize:10, fill:'#9198ad'}} />
              <Tooltip contentStyle={{background:'#1a1e28', border:'1px solid #2a2f3d', borderRadius:6, fontSize:12}} />
              <Line type="monotone" dataKey="completed" stroke="var(--accent)" strokeWidth={2} dot={{fill:'var(--accent)', r:4}} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Cycle Time */}
        <div className="dash-card">
          <div className="dash-card-title">Avg Cycle Time per Column (hours)</div>
          {ctData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={ctData} margin={{top:5, right:10, bottom:30, left:0}}>
                <XAxis dataKey="name" tick={{fontSize:10, fill:'#9198ad'}} angle={-30} textAnchor="end" />
                <YAxis tick={{fontSize:10, fill:'#9198ad'}} />
                <Tooltip contentStyle={{background:'#1a1e28', border:'1px solid #2a2f3d', borderRadius:6, fontSize:12}} />
                <Bar dataKey="avg" fill="var(--accent2)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="no-data">Move cards to generate cycle time data</div>}
        </div>

        {/* MLflow Runs Table */}
        <div className="dash-card dash-card-wide">
          <div className="dash-card-title">Recent MLflow Runs</div>
          {mlflowRuns.length > 0 ? (
            <div className="runs-table-wrap">
              <table className="runs-table">
                <thead>
                  <tr><th>Run ID</th><th>Status</th><th>Card</th><th>Outcome</th><th>Metrics</th></tr>
                </thead>
                <tbody>
                  {mlflowRuns.slice(0, 10).map(r => (
                    <tr key={r.run_id}>
                      <td><code>{r.run_id.slice(0, 12)}…</code></td>
                      <td><span className={`run-status-badge ${r.status?.toLowerCase()}`}>{r.status}</span></td>
                      <td>{r.tags?.['kanban.title'] || '—'}</td>
                      <td>{r.tags?.['kanban.outcome'] || '—'}</td>
                      <td style={{fontFamily:'var(--font-mono)', fontSize:11}}>
                        {Object.entries(r.metrics || {}).slice(0,2).map(([k,v]) => `${k}:${typeof v==='number'?v.toFixed(3):v}`).join('  ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="no-data">No MLflow runs yet — move a card to Running to start one</div>}
        </div>

        {/* WIP Violations */}
        <div className="dash-card">
          <div className="dash-card-title">Recent WIP Violations</div>
          {violations.length > 0 ? (
            <div className="violations-list">
              {violations.slice(0, 6).map(v => (
                <div key={v.id} className="violation-row">
                  <span className="v-col">{v.column_name}</span>
                  <span className="v-wip">{v.current_wip}/{v.limit}</span>
                  <span className="v-time">{new Date(v.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : <div className="no-data">No WIP violations — great discipline! ✓</div>}
        </div>
      </div>
    </div>
  );
}

function KPI({ label, value, icon, sub, color }) {
  return (
    <div className="kpi">
      <span className="kpi-icon">{icon}</span>
      <div>
        <div className="kpi-value" style={color ? {color} : {}}>{value}</div>
        <div className="kpi-label">{label}{sub && <span className="kpi-sub"> ({sub})</span>}</div>
      </div>
    </div>
  );
}
