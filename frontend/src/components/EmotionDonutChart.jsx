import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { AlertTriangle, Clock } from 'lucide-react';

const MONO_SHADES = ['#ffffff', '#c5c8d2', '#868a98', '#4f5360', '#2d303a'];

const DEFAULT_DISTRIBUTION = [
  { name: 'Happy', value: 45 },
  { name: 'Neutral', value: 25 },
  { name: 'Sad', value: 15 },
  { name: 'Angry', value: 10 },
  { name: 'Fear', value: 5 },
];

export function EmotionDonutChart({ data = DEFAULT_DISTRIBUTION, alerts = [] }) {
  const chartData = data && data.length > 0 ? data : DEFAULT_DISTRIBUTION;

  return (
    <div className="mono-card space-y-5 p-4 sm:space-y-6 sm:p-6">
      {/* Header */}
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-white/60 text-sm">☺</span>
          <h3 className="text-white font-semibold text-base tracking-tight">
            Emotion Distribution (Today)
          </h3>
        </div>
        <span className="status-pill max-w-full whitespace-normal text-[11px]">Real-Time Aggregate</span>
      </div>

      {/* Donut Chart */}
      <div className="h-44 w-full relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              innerRadius={50}
              outerRadius={75}
              paddingAngle={3}
              dataKey="value"
              stroke="#0b0c0e"
              strokeWidth={2}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={MONO_SHADES[index % MONO_SHADES.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#0c0d11',
                borderColor: 'rgba(255,255,255,0.15)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '12px',
                fontFamily: 'monospace',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Monochrome Legend */}
      <div className="grid grid-cols-2 gap-x-2 gap-y-2 border-t border-white/5 pt-4 text-xs text-[#a0a4b0] sm:grid-cols-3 sm:gap-x-3">
        {chartData.map((item, index) => (
          <div key={item.name} className="flex min-w-0 items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: MONO_SHADES[index % MONO_SHADES.length] }}
            />
            <span className="min-w-0 truncate font-medium text-white/90">{item.name}</span>
            <span className="ml-auto shrink-0 font-mono text-[11px] text-[#717686]">
              {item.value}%
            </span>
          </div>
        ))}
      </div>

      {/* Recent High-Frustration Alerts (from Reference Image 1 & 2) */}
      <div className="border-t border-white/5 pt-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-white/90 uppercase tracking-wider mb-2">
          <AlertTriangle size={13} className="text-white/70" />
          <span>Recent High-Frustration Alerts</span>
        </div>

        <div className="space-y-2">
          <div className="flex flex-col items-start gap-2 rounded-xl border border-white/5 bg-white/[0.03] p-3 sm:flex-row sm:justify-between sm:gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="w-2 h-2 rounded-full bg-white mt-1 shrink-0" />
              <div>
                <p className="break-words text-xs font-medium text-white">
                  High Frustration Detected
                </p>
                <p className="text-[11px] text-[#717686] font-mono">
                  Agent #04 • Call Session #1178
                </p>
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-1 self-end font-mono text-[10px] text-[#717686] sm:self-auto">
              <Clock size={10} /> 2m ago
            </span>
          </div>

          <div className="flex flex-col items-start gap-2 rounded-xl border border-white/5 bg-white/[0.03] p-3 sm:flex-row sm:justify-between sm:gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="w-2 h-2 rounded-full bg-[#8c909c] mt-1 shrink-0" />
              <div>
                <p className="break-words text-xs font-medium text-white">
                  Acoustic Agitation Spike (320 Hz)
                </p>
                <p className="text-[11px] text-[#717686] font-mono">
                  Agent #02 • Call Session #1172
                </p>
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-1 self-end font-mono text-[10px] text-[#717686] sm:self-auto">
              <Clock size={10} /> 14m ago
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EmotionDonutChart;
