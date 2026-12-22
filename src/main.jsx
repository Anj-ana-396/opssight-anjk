import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HiOutlineChartBar, HiOutlineExclamationTriangle, HiOutlineClock, HiOutlineArrowTrendingUp,
  HiOutlineCalendarDays, HiOutlineChevronDown, HiOutlineAdjustmentsHorizontal, HiOutlineMagnifyingGlass,
  HiOutlineCheck, HiOutlineSquares2X2, HiOutlineArrowRight, HiOutlineCpuChip, HiOutlineInformationCircle } from 'react-icons/hi2';
import './style.css';

const compact = n => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
const number = n => new Intl.NumberFormat('en').format(n);
const pct = n => `${n.toFixed(2)}%`;
const dateLabel = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const shiftDate = (d, amount) => new Date(Date.parse(d) + amount * 86400000).toISOString().slice(0, 10);

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 18h5l3-9 5 16 4-12 3 5h4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
}

function ServiceSelect({ services, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const container = useRef(null);
  const trigger = useRef(null);
  const id = useId();
  const options = ['', ...services];
  const selected = Math.max(0, options.indexOf(value));
  useEffect(() => {
    if (!open) return;
    const closeOutside = event => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);
  const choose = index => {
    onChange(options[index]);
    setOpen(false);
    trigger.current?.focus();
  };
  const handleKey = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault(); setOpen(false); return;
    }
    if (event.key === 'Tab') { setOpen(false); return; }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!open) { setActive(selected); setOpen(true); return; }
      if (event.key === 'Home') setActive(0);
      else if (event.key === 'End') setActive(options.length - 1);
      else setActive(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); choose(active);
    }
  };
  return <div className="service-picker" ref={container}>
    <button ref={trigger} className={`service-trigger ${open ? 'is-open' : ''}`}
      aria-label={`Filter by service, selected ${value || 'All services'}`}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      aria-activedescendant={open ? `${id}-${active}` : undefined}
      role="combobox" onKeyDown={handleKey}
      onClick={() => { setActive(selected); setOpen(!open); }}>
      <span className="picker-icon"><HiOutlineAdjustmentsHorizontal/></span>
      <span className="picker-copy"><small>Service</small><strong>{value || 'All services'}</strong></span>
      <HiOutlineChevronDown className="picker-chevron"/>
    </button>
    {open && <div className="service-menu">
      <div className="menu-heading"><span>Filter by service</span><small>{services.length} available</small></div>
      <div id={id} role="listbox" aria-label="Services" className="menu-options">
        {options.map((name, i) => <div key={name} id={`${id}-${i}`} role="option"
          aria-selected={i === selected} className={`menu-option ${i === active ? 'is-active' : ''} ${i === selected ? 'is-selected' : ''}`}
          onMouseMove={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
          <span className="option-icon">{i === 0 ? <HiOutlineSquares2X2/> : <HiOutlineCpuChip/>}</span>
          <span>{name || 'All services'}</span>{i === selected && <HiOutlineCheck className="option-check"/>}
        </div>)}
      </div>
    </div>}
  </div>;
}

function Sparkline({ values, kind }) {
  if (!values.length) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => [i * 112 / Math.max(1, values.length - 1), 34 - (v - min) / (max - min || 1) * 27]);
  return <svg className={`spark ${kind}`} viewBox="0 0 112 40" aria-hidden="true">
    <path d={points.map(([x,y],i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx={points.at(-1)[0]} cy={points.at(-1)[1]} r="3" fill="currentColor"/>
  </svg>;
}

function MetricCard({ theme, icon: Icon, label, value, detail, values }) {
  return <article className={`metric-card ${theme}`}>
    <div className="metric-top"><span className="metric-icon"><Icon /></span><span>{label}</span></div>
    <div className="metric-bottom"><div><strong>{value}</strong><p>{detail}</p></div><Sparkline values={values} kind={theme}/></div>
  </article>;
}

function TrendChart({ series }) {
  const [metric, setMetric] = useState('requests');
  const [hover, setHover] = useState(null);
  useEffect(() => setHover(null), [series, metric]);
  const vals = series.map(d => d[metric]);
  const rawMax = Math.max(0, ...vals);
  const step = metric === 'requests' ? Math.max(1, Math.ceil(rawMax / 4 / 500000) * 500000) : Math.max(0.25, Math.ceil(rawMax / 4 / 0.25) * 0.25);
  const ceiling = step * 4;
  const x = i => 58 + i * 664 / Math.max(1, series.length - 1);
  const y = v => 190 - v / ceiling * 166;
  const line = vals.map((v,i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const area = vals.length ? `${line} L${x(vals.length-1)},190 L58,190 Z` : '';
  const active = hover === null ? null : series[hover];
  return <section className="panel trend-panel">
    <div className="panel-heading"><div><div className="eyebrow">PERFORMANCE</div><h2>Usage trends</h2></div>
      <div className="segmented" aria-label="Chart metric">
        {['requests','errorRate'].map(m => <button key={m} className={metric === m ? 'selected' : ''} onClick={() => setMetric(m)}>{m === 'requests' ? 'Requests' : 'Error rate'}</button>)}
      </div>
    </div>
    <div className="chart-wrap">
      {series.length ? <svg className="chart" viewBox="0 0 744 225" role="img" aria-label={metric === 'requests' ? 'Daily request volume' : 'Daily error rate'}
        onMouseLeave={() => setHover(null)} onMouseMove={e => {
          const r = e.currentTarget.getBoundingClientRect();
          const pos = (e.clientX - r.left) / r.width * 744;
          setHover(Math.max(0, Math.min(series.length - 1, Math.round((pos - 58) / 664 * (series.length - 1)))));
        }}>
        <defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8c69d6" stopOpacity=".34"/><stop offset="100%" stopColor="#bba8ed" stopOpacity=".025"/></linearGradient></defs>
        {[0,1,2,3,4].map(i => <g key={i}><line x1="58" x2="722" y1={190-i*41.5} y2={190-i*41.5} stroke="#e5e0ee" strokeDasharray="4 5"/>
          <text x="46" y={194-i*41.5} textAnchor="end" className="axis">{metric === 'requests' ? compact(step*i) : `${(step*i).toFixed(2).replace(/0$/, '').replace(/\.$/, '')}%`}</text></g>)}
        <path d={area} fill="url(#chartFill)"/><path d={line} fill="none" stroke="#7250b9" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
        {[...new Set([0, Math.round((series.length-1)*.25), Math.round((series.length-1)*.5), Math.round((series.length-1)*.75), series.length-1])].map(i =>
          <text key={i} x={x(i)} y="216" textAnchor={i === 0 ? 'start' : i === series.length-1 ? 'end' : 'middle'} className="axis">{dateLabel(series[i].date)}</text>)}
        {active && <g><line x1={x(hover)} x2={x(hover)} y1="24" y2="190" stroke="#8d75be" strokeDasharray="4 4"/><circle cx={x(hover)} cy={y(vals[hover])} r="5" fill="#76d9ac" stroke="#55408a" strokeWidth="2"/></g>}
      </svg> : <div className="empty-chart">No usage matches these filters.</div>}
      {active && <div className="chart-tooltip">{dateLabel(active.date)} · {metric === 'requests' ? number(active.requests) : pct(active.errorRate)}</div>}
    </div>
    <div className="chart-legend"><span className="legend-dot"/>{metric === 'requests' ? 'Daily requests' : 'Daily error rate'}<span className="legend-note">UTC · selected period</span></div>
  </section>;
}

function Attention({ alerts, onSelect }) {
  const alert = alerts[0];
  return <section className="attention">
    <div className="attention-art" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="attention-icon"><HiOutlineArrowTrendingUp/></div>
    <div className="eyebrow">PRIORITY INSIGHT</div>
    <h2>{alert ? 'Needs attention' : 'No rising errors'}</h2>
    {alert ? <>
      <div className="alert-service"><span className="alert-dot"/>{alert.name}</div>
      <p>Error rate reached <b>{pct(alert.latestErrorRate)}</b> on {dateLabel(alert.latestDate)}, up <b>{alert.delta.toFixed(2)} pp</b> from its prior 7 observed days.</p>
      <button onClick={() => onSelect(alert.name)}>Inspect service <HiOutlineArrowRight/></button>
    </> : <p>No service meets the rising-error threshold in this selection.</p>}
  </section>;
}

function DateControl({ range, bounds, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(range);
  const choose = days => {
    const from = [bounds.from, shiftDate(bounds.to, 1-days)].sort().at(-1);
    onChange({ from, to: bounds.to }); setOpen(false);
  };
  return <div className="date-control">
    <button className="control" onClick={() => { setDraft(range); setOpen(!open); }} aria-expanded={open}><HiOutlineCalendarDays/>{dateLabel(range.from)} – {dateLabel(range.to)}, {range.to.slice(0,4)}<HiOutlineChevronDown/></button>
    {open && <div className="date-popover">
      <div className="preset-row">{[7,14,30].map(d => <button key={d} onClick={() => choose(d)}>{d} days</button>)}</div>
      <label>From<input type="date" min={bounds.from} max={bounds.to} value={draft.from} onChange={e => setDraft({ ...draft, from:e.target.value })}/></label>
      <label>To<input type="date" min={bounds.from} max={bounds.to} value={draft.to} onChange={e => setDraft({ ...draft, to:e.target.value })}/></label>
      <button className="apply" disabled={!draft.from || !draft.to || draft.from > draft.to || draft.from < bounds.from || draft.to > bounds.to} onClick={() => {onChange(draft);setOpen(false);}}>Apply range</button>
    </div>}
  </div>;
}

function ServiceTable({ services, onSelect, search, setSearch }) {
  return <section className="panel services-panel" id="services">
    <div className="panel-heading"><div><div className="eyebrow">SERVICE HEALTH</div><h2>Service breakdown <span className="count">{services.length}</span></h2></div>
      <label className="search"><HiOutlineMagnifyingGlass/><input placeholder="Search services" value={search} onChange={e => setSearch(e.target.value)}/></label>
    </div>
    <div className="table-scroll"><table><thead><tr><th>Service</th><th>Requests</th><th>Error rate</th><th>Mean daily p95</th><th>Latest status</th><th></th></tr></thead>
      <tbody>{services.map((s,i) => <tr key={s.name}>
        <td><div className="service-name"><span className={`service-icon tone-${i%4}`}><HiOutlineCpuChip/></span><span><b>{s.name}</b><small>{s.region}</small></span></div></td>
        <td>{compact(s.requests)}</td><td>{pct(s.errorRate)}</td><td>{s.meanP95 === null ? '—' : `${Math.round(s.meanP95)} ms`}</td>
        <td><span className={`status ${s.status.toLowerCase()}`}><i/>{s.status}</span></td>
        <td><button className="row-action" onClick={() => onSelect(s.name)} aria-label={`Filter to ${s.name}`}><HiOutlineArrowRight/></button></td>
      </tr>)}</tbody></table>{!services.length && <p className="empty-chart">No matching services.</p>}</div>
  </section>;
}

function App() {
  const [range, setRange] = useState(null);
  const [service, setService] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (range) { params.set('from', range.from); params.set('to', range.to); }
    if (service) params.set('service', service);
    if (search.trim()) params.set('search', search.trim());
    setLoading(true);
    fetch(`/api/overview?${params}`, { signal: controller.signal }).then(r => {
      if (!r.ok) throw new Error('Unable to load usage data');
      return r.json();
    }).then(d => {setData(d);setError(''); if (!range) setRange(d.bounds);})
      .catch(e => {if (e.name !== 'AbortError') setError(e.message);})
      .finally(() => {if (!controller.signal.aborted) setLoading(false);});
    return () => controller.abort();
  }, [range, service, search]);
  const values = useMemo(() => data?.series || [], [data]);
  const selectService = name => {setService(name);setSearch('');window.scrollTo({ top: 0, behavior: 'smooth' });};
  return <>
    <header className="topbar"><div className="top-inner">
      <a className="brand" href="#overview"><BrandMark/><span>OpsSight<span className="brand-period">.</span></span></a>
      <nav><a className="nav-active" href="#overview">Overview</a><a href="#services">Services</a></nav>
      <div className="header-right"><span className="avatar" aria-label="Operations workspace">OP</span></div>
    </div></header>
    <main id="overview">
      <div className="page-heading"><div><div className="eyebrow breadcrumb">WORKSPACE <span>/</span> OVERVIEW</div>
        <h1>Operations overview</h1><p>Service performance at a glance. Find what needs attention.</p></div>
        {range && data && <DateControl range={range} bounds={data.bounds} onChange={setRange}/>}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {data && <>
        <div className="filter-row"><ServiceSelect services={data.allServices} value={service} onChange={setService}/>
          <span className="scope">{loading ? 'Updating…' : `${data.services.length} services in view`}</span>
        </div>
        <div className="metrics">
          <MetricCard theme="plum" icon={HiOutlineChartBar} label="Total requests" value={compact(data.summary.requests)} detail="Across selected period" values={values.map(d => d.requests)}/>
          <MetricCard theme="lilac" icon={HiOutlineExclamationTriangle} label="Error rate" value={pct(data.summary.errorRate)} detail={`${number(data.summary.errors)} failed requests`} values={values.map(d => d.errorRate)}/>
          <MetricCard theme="mint" icon={HiOutlineClock} label="Mean daily p95" value={data.summary.meanP95 === null ? '—' : `${Math.round(data.summary.meanP95)} ms`} detail="Mean of reported daily values" values={values.map(d => d.meanP95).filter(v => v !== null)}/>
        </div>
        <div className="middle-grid"><TrendChart series={values}/><Attention alerts={data.alerts} onSelect={selectService}/></div>
        <ServiceTable services={data.services} onSelect={selectService} search={search} setSearch={setSearch}/>
        <details className="quality"><summary><HiOutlineInformationCircle/> Data notes · {data.quality.input} source records</summary>
          <p>Service and region names are normalized. {data.quality.duplicates} exact duplicate and {data.quality.conflicts} conflicting key were skipped, keeping the first record. {data.quality.missingLatency} missing latency values are excluded from p95 averages. {data.quality.invalidCost} invalid cost value is treated as missing. {data.quality.invalid} invalid records were removed.</p>
          <p>Status uses the latest observed day. Investigate ≥ 1% errors, Watch ≥ 0.5%. Priority signals require ≥ 1% errors and a rise of at least 0.5 percentage points against the prior seven observed days. Mean daily p95 averages reported service-day p95 values and is not a combined percentile.</p>
        </details>
      </>}
      {!data && !error && <p>Loading usage data…</p>}
      <footer><BrandMark/> OpsSight <span>· Operations workspace</span></footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
