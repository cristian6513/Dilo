import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SalesCharts({ days, isDarkMode }) {
  const gridColor = isDarkMode ? '#334155' : '#e2e8f0';
  const tickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#1e293b' : '#fff',
    border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: isDarkMode ? '#e2e8f0' : '#334155',
  };

  const labelClass = isDarkMode
    ? 'text-[10px] font-bold uppercase tracking-wider mb-1 text-slate-500'
    : 'text-[10px] font-bold uppercase tracking-wider mb-1 text-slate-400';

  return (
    <>
      <p className={labelClass}>Pedidos <span className="font-normal normal-case">(unidades)</span></p>
      <div className="h-[110px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={days} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FF4D1C" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#FF4D1C" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => [value + ' pedidos', '📦 Pedidos']} />
            <Area type="monotone" dataKey="orders" stroke="#FF4D1C" strokeWidth={2.5} fillOpacity={1} fill="url(#colorOrders)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className={`${labelClass} mt-3`}>Ingresos <span className="font-normal normal-case">(COP)</span></p>
      <div className="h-[110px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={days} margin={{ top: 4, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 10, fill: tickColor }}
              axisLine={false}
              tickLine={false}
              width={42}
              tickFormatter={v => v >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v}`}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => ['$' + value.toLocaleString() + ' COP', '💰 Ingresos']} />
            <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
