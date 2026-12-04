import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { getEmotionConfig, CHART_COLORS } from '../utils/emotionConfig';

/**
 * Reusable emotion bar chart component.
 * @param {Object} props
 * @param {Object} props.scores - { emotionLabel: number }
 * @param {string} [props.title]
 * @param {number} [props.height=300]
 */
export default function EmotionChart({ scores, title, height = 300 }) {
  if (!scores || Object.keys(scores).length === 0) return null;

  const data = Object.entries(scores)
    .map(([name, value]) => ({
      name,
      value: parseFloat(value) || 0,
      config: getEmotionConfig(name),
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="glass-card min-w-0 p-4 sm:p-6">
      {title && (
        <h3 className="text-sm font-semibold text-[#9ca0bf] uppercase tracking-wider mb-4">
          {title}
        </h3>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(108,99,255,0.08)" />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fill: '#9ca0bf', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(108,99,255,0.15)' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={76}
            tick={{ fill: '#e4e4f0', fontSize: 11 }}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(15, 16, 25, 0.95)',
              border: '1px solid rgba(108, 99, 255, 0.3)',
              borderRadius: '12px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              color: '#e4e4f0',
            }}
            formatter={(v) => [`${v.toFixed(2)}%`, 'Score']}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={28}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.config.color || CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
