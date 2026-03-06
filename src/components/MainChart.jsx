import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart, Bar, ComposedChart } from 'recharts';
import { useMemo, useState } from 'react';
import { TrendingUp, BarChart3, BarChart2 } from 'lucide-react';
import { analyzeTechnicals } from '../utils/technicalIndicators';
import PipsChart from './PipsChart';
import CandlestickChart from './CandlestickChart';
import { useTheme } from '../contexts/ThemeContext';

export default function MainChart({ historicalData, coin, predictions, selectedTimeframe }) {
  const [chartMode, setChartMode] = useState('price'); // 'price', 'pips', or 'candlestick'
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const chartData = useMemo(() => {
    if (!historicalData) return [];

    const prices = historicalData.prices.map(p => p.price);
    const volumes = historicalData.volumes.map(v => v.volume);
    const analysis = analyzeTechnicals(prices, volumes);

    // Get last 7 days of data
    const last7Days = historicalData.prices.slice(-168); // 168 hours = 7 days

    return last7Days.map((item, index) => {
      const timestamp = new Date(item.timestamp);
      const volumeData = historicalData.volumes.find(v =>
        Math.abs(v.timestamp - item.timestamp) < 3600000
      );

      const bbIndex = analysis.bollingerBands.middle.length - (last7Days.length - index);
      const smaIndex = prices.length - (last7Days.length - index);

      return {
        time: timestamp.toLocaleDateString() + ' ' + timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        price: item.price,
        volume: volumeData ? volumeData.volume : 0,
        upperBB: bbIndex >= 0 ? analysis.bollingerBands.upper[bbIndex] : null,
        middleBB: bbIndex >= 0 ? analysis.bollingerBands.middle[bbIndex] : null,
        lowerBB: bbIndex >= 0 ? analysis.bollingerBands.lower[bbIndex] : null,
      };
    });
  }, [historicalData]);

  // Add predicted price to the end
  const chartDataWithPrediction = useMemo(() => {
    if (!predictions || !predictions[selectedTimeframe] || !chartData.length) {
      return chartData;
    }

    const prediction = predictions[selectedTimeframe];
    const lastDataPoint = chartData[chartData.length - 1];

    // Add predicted point
    return [
      ...chartData,
      {
        ...lastDataPoint,
        time: 'Predicted',
        predictedPrice: prediction.predictedPrice,
        predictedHigh: prediction.priceRange.high,
        predictedLow: prediction.priceRange.low
      }
    ];
  }, [chartData, predictions, selectedTimeframe]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm p-4 rounded-lg border border-gray-200 dark:border-purple-500/30 shadow-lg transition-colors">
          <p className="text-gray-900 dark:text-white font-semibold mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: ${entry.value?.toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (!chartData.length && chartMode === 'price') {
    return (
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20 h-[600px] flex items-center justify-center transition-colors">
        <p className="text-gray-900 dark:text-white">Loading chart data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Chart Mode Toggle - Always visible */}
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-4 border border-gray-200 dark:border-purple-500/20 shadow-lg dark:shadow-none transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Chart Display</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">Switch between price and pips view</p>
          </div>
          <div className="flex bg-gray-100 dark:bg-white/5 rounded-lg p-1 border border-gray-200 dark:border-white/10 transition-colors">
            <button
              onClick={() => setChartMode('price')}
              className={`flex items-center space-x-2 px-3 py-2 rounded transition-all ${
                chartMode === 'price'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm font-semibold">Price</span>
            </button>
            <button
              onClick={() => setChartMode('candlestick')}
              className={`flex items-center space-x-2 px-3 py-2 rounded transition-all ${
                chartMode === 'candlestick'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span className="text-sm font-semibold">Candles</span>
            </button>
            <button
              onClick={() => setChartMode('pips')}
              className={`flex items-center space-x-2 px-3 py-2 rounded transition-all ${
                chartMode === 'pips'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm font-semibold">Pips</span>
            </button>
          </div>
        </div>
      </div>

      {/* Conditional Chart Rendering */}
      {chartMode === 'pips' ? (
        <PipsChart historicalData={historicalData} coin={coin} />
      ) : chartMode === 'candlestick' ? (
        <CandlestickChart historicalData={historicalData} coin={coin} />
      ) : (
        <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-6 border border-gray-200 dark:border-purple-500/20 shadow-lg dark:shadow-none transition-colors">
          <div className="mb-4">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
              {coin.name} Price Chart
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Last 7 days with Bollinger Bands
            </p>
          </div>

      {/* Price Chart with Bollinger Bands */}
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartDataWithPrediction} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"} />
          <XAxis
            dataKey="time"
            stroke={isDark ? "#9ca3af" : "#374151"}
            tick={{ fill: isDark ? '#9ca3af' : '#111827', fontSize: 10 }}
            interval="preserveStartEnd"
            minTickGap={50}
          />
          <YAxis
            stroke={isDark ? "#9ca3af" : "#374151"}
            tick={{ fill: isDark ? '#9ca3af' : '#111827', fontSize: 12 }}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />

          {/* Bollinger Bands */}
          <Line
            type="monotone"
            dataKey="upperBB"
            stroke="#ef4444"
            dot={false}
            strokeWidth={1}
            name="Upper BB"
            strokeDasharray="3 3"
          />
          <Line
            type="monotone"
            dataKey="middleBB"
            stroke="#f59e0b"
            dot={false}
            strokeWidth={1}
            name="Middle BB"
          />
          <Line
            type="monotone"
            dataKey="lowerBB"
            stroke="#10b981"
            dot={false}
            strokeWidth={1}
            name="Lower BB"
            strokeDasharray="3 3"
          />

          {/* Price Line */}
          <Area
            type="monotone"
            dataKey="price"
            stroke="#a855f7"
            strokeWidth={3}
            fill="url(#colorPrice)"
            name="Price"
          />

          {/* Predicted Price */}
          <Line
            type="monotone"
            dataKey="predictedPrice"
            stroke="#22c55e"
            strokeWidth={2}
            dot={{ r: 6 }}
            name="Predicted"
            strokeDasharray="5 5"
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Volume Chart */}
      <ResponsiveContainer width="100%" height={100} className="mt-4">
        <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6}/>
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.1}/>
            </linearGradient>
          </defs>
          <XAxis dataKey="time" hide />
          <YAxis hide />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-slate-800/95 backdrop-blur-sm p-2 rounded border border-purple-500/30">
                    <p className="text-white text-sm">
                      Volume: ${(payload[0].value / 1e9).toFixed(2)}B
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="volume"
            stroke="#6366f1"
            fill="url(#colorVolume)"
          />
        </AreaChart>
      </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
