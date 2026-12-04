import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

const DEFAULT_DATA = [
  { time: '10:00', valence: 0.40, arousal: 0.35 },
  { time: '10:05', valence: 0.52, arousal: 0.38 },
  { time: '10:10', valence: 0.68, arousal: 0.42 },
  { time: '10:15', valence: 0.32, arousal: 0.50 },
  { time: '10:20', valence: -0.22, arousal: 0.55 },
  { time: '10:25', valence: 0.28, arousal: 0.45 },
  { time: '10:30', valence: 0.62, arousal: 0.36 },
  { time: '10:35', valence: 0.74, arousal: 0.30 },
];

export function ValenceDynamicsChart({ data = DEFAULT_DATA }) {
  return (
    <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-white/60 text-sm">📈</span>
          <h3 className="text-white font-semibold text-base tracking-tight">
            Valence & Arousal Dynamics Over Time
          </h3>
        </div>
        <span className="status-pill text-[11px]">
          Continuous Multi-Task Output
        </span>
      </div>

      {/* Recharts Curve */}
      <div className="h-56 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="time"
              stroke="#555966"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <YAxis
              domain={[-0.5, 1.0]}
              ticks={[-0.5, -0.1, 0.3, 1.0]}
              stroke="#555966"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0c0d11',
                borderColor: 'rgba(255,255,255,0.15)',
                borderRadius: '10px',
                color: '#fff',
                fontSize: '12px',
                fontFamily: 'monospace',
              }}
            />
            {/* Valence: Solid White Curve with circles */}
            <Line
              type="monotone"
              dataKey="valence"
              stroke="#ffffff"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#ffffff', stroke: '#0b0c0e', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#ffffff' }}
              name="Valence (Pleasantness)"
            />
            {/* Arousal: Dashed Gray Line */}
            <Line
              type="monotone"
              dataKey="arousal"
              stroke="#8c909c"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={{ r: 3, fill: '#8c909c', stroke: '#0b0c0e', strokeWidth: 1 }}
              activeDot={{ r: 5, fill: '#8c909c' }}
              name="Arousal (Activation)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2 text-xs text-[#8c909c] sm:justify-end">
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-white" />
          <span>Valence (State)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-[#8c909c] border-b border-dashed border-white/60" />
          <span>Arousal (Intensity)</span>
        </div>
      </div>
    </div>
  );
}

export default ValenceDynamicsChart;
