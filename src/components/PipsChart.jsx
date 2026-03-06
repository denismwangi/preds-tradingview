import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { calculatePipsTimeSeries, calculateAveragePipsMovement, formatPips, getPipArrow } from '../utils/pipsCalculator';
import { useTheme } from '../contexts/ThemeContext';

export default function PipsChart({ historicalData, coin }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const pipsData = useMemo(() => {
    if (!historicalData || !historicalData.prices) return { series: [], stats: null };

    const series = calculatePipsTimeSeries(historicalData.prices);
    const stats = series.length > 0 ? calculateAveragePipsMovement(series, 24) : null;

    // Get last 48 hours for display
    const displayData = series.slice(-48).map(item => ({
      ...item,
      time: new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      absValue: Math.abs(item.pips)
    }));

    return { series: displayData, stats, fullSeries: series };
  }, [historicalData]);

  if (!pipsData.series.length) {
    return (
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20 h-[600px] flex items-center justify-center">
        <p className="text-gray-900 dark:text-white">Loading pips data...</p>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800/95 backdrop-blur-sm p-4 rounded-lg border border-purple-500/30">
          <p className="text-gray-900 dark:text-white font-semibold mb-2">{label}</p>
          <p className="text-sm">
            <span className="text-gray-600 dark:text-gray-400">Price: </span>
            <span className="text-gray-900 dark:text-white font-mono">${data.price.toFixed(2)}</span>
          </p>
          <p className="text-sm">
            <span className="text-gray-600 dark:text-gray-400">Change: </span>
            <span className={data.pips >= 0 ? 'text-green-400' : 'text-red-400'}>
              {formatPips(data.pips)} {getPipArrow(data.pips)}
            </span>
          </p>
          <p className="text-sm">
            <span className="text-gray-600 dark:text-gray-400">Cumulative: </span>
            <span className={data.cumulativePips >= 0 ? 'text-green-400' : 'text-red-400'}>
              {formatPips(data.cumulativePips)}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  const currentPips = pipsData.series[pipsData.series.length - 1];
  const totalCumulativePips = currentPips?.cumulativePips || 0;

  return (
    <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-6 border border-gray-200 dark:border-purple-500/20">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
              {coin.name} Pips Direction
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Real-time price movement in pips (last 48 hours)
            </p>
          </div>

          {/* Current Pips Display */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center space-x-2 mb-1">
              {currentPips?.direction === 'up' ? (
                <TrendingUp className="w-5 h-5 text-green-400" />
              ) : currentPips?.direction === 'down' ? (
                <TrendingDown className="w-5 h-5 text-red-400" />
              ) : (
                <Activity className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              )}
              <span className="text-gray-600 dark:text-gray-400 text-sm">Latest Change</span>
            </div>
            <p className={`text-2xl font-bold font-mono ${
              currentPips?.pips >= 0
                ? 'text-green-400'
                : 'text-red-400'
            }`}>
              {formatPips(currentPips?.pips || 0)} {getPipArrow(currentPips?.pips || 0)}
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        {pipsData.stats && (
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Avg Movement</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white font-mono">
                {pipsData.stats.averagePips.toFixed(2)} pips
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Up Moves</p>
              <p className="text-lg font-bold text-green-400">
                {pipsData.stats.upMoves}
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Down Moves</p>
              <p className="text-lg font-bold text-red-400">
                {pipsData.stats.downMoves}
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Cumulative</p>
              <p className={`text-lg font-bold font-mono ${
                totalCumulativePips >= 0
                  ? 'text-green-400'
                  : 'text-red-400'
              }`}>
                {formatPips(totalCumulativePips)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Pips Bar Chart */}
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={pipsData.series} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"} />
          <XAxis
            dataKey="time"
            stroke={isDark ? "#9ca3af" : "#374151"}
            tick={{ fill: isDark ? '#9ca3af' : '#111827', fontSize: 10 }}
            interval="preserveStartEnd"
            minTickGap={30}
          />
          <YAxis
            stroke={isDark ? "#9ca3af" : "#374151"}
            tick={{ fill: isDark ? '#9ca3af' : '#111827', fontSize: 12 }}
            label={{ value: 'Pips', angle: -90, position: 'insideLeft', fill: isDark ? '#9ca3af' : '#111827' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#6b7280" strokeWidth={2} />
          <Bar dataKey="pips" radius={[4, 4, 0, 0]}>
            {pipsData.series.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.pips >= 0 ? '#22c55e' : '#ef4444'}
                opacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="mt-4 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-gray-900 dark:text-white">Positive Pips (Price Up)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-gray-900 dark:text-white">Negative Pips (Price Down)</span>
        </div>
      </div>

      {/* Trend Indicator */}
      {pipsData.stats && (
        <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400">24h Trend Analysis:</span>
            <div className="flex items-center space-x-2">
              {pipsData.stats.trend === 'bullish' ? (
                <>
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 font-bold">BULLISH</span>
                </>
              ) : pipsData.stats.trend === 'bearish' ? (
                <>
                  <TrendingDown className="w-5 h-5 text-red-400" />
                  <span className="text-red-400 font-bold">BEARISH</span>
                </>
              ) : (
                <>
                  <Activity className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-600 dark:text-gray-400 font-bold">NEUTRAL</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
