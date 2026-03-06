import { useMemo, useEffect, useRef } from 'react';
import { ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Bar, Line } from 'recharts';
import { BarChart2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export default function CandlestickChart({ historicalData, coin }) {
  const tradingViewRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    // Clear previous widget
    if (tradingViewRef.current) {
      tradingViewRef.current.innerHTML = '';
    }

    // Create TradingView widget script
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (typeof window.TradingView !== 'undefined' && tradingViewRef.current) {
        new window.TradingView.widget({
          autosize: true,
          symbol: `BINANCE:${coin.symbol}`,
          interval: '60',
          timezone: 'Etc/UTC',
          theme: theme === 'dark' ? 'dark' : 'light',
          style: '1',
          locale: 'en',
          toolbar_bg: theme === 'dark' ? '#1e222d' : '#f1f3f6',
          enable_publishing: false,
          hide_side_toolbar: false,
          allow_symbol_change: false,
          save_image: false,
          container_id: 'tradingview_widget',
          studies: [
            'MASimple@tv-basicstudies',
            'RSI@tv-basicstudies',
            'MACD@tv-basicstudies'
          ],
          backgroundColor: theme === 'dark' ? '#131722' : '#ffffff',
          gridColor: theme === 'dark' ? 'rgba(42, 46, 57, 0.5)' : 'rgba(0, 0, 0, 0.06)',
          hide_legend: false,
          withdateranges: true,
          hide_volume: false,
          support_host: 'https://www.tradingview.com'
        });
      }
    };

    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [coin.symbol, theme]);

  const candleData = useMemo(() => {
    if (!historicalData) {
      console.log('No historical data');
      return [];
    }

    if (!historicalData.ohlc || !Array.isArray(historicalData.ohlc)) {
      console.log('No OHLC data or not an array:', historicalData);
      return [];
    }

    if (historicalData.ohlc.length === 0) {
      console.log('OHLC array is empty');
      return [];
    }

    // Get last 100 candles for display
    const last100 = historicalData.ohlc.slice(-100);

    return last100.map((candle) => {
      const timestamp = new Date(candle.timestamp);
      const isGreen = candle.close >= candle.open;

      return {
        time: timestamp.toLocaleDateString() + ' ' + timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
        isGreen,
        // For drawing wicks
        wickHigh: candle.high,
        wickLow: candle.low,
        // For drawing body
        bodyTop: Math.max(candle.open, candle.close),
        bodyBottom: Math.min(candle.open, candle.close),
        bodyHeight: Math.abs(candle.close - candle.open)
      };
    });
  }, [historicalData]);

  if (!candleData.length) {
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-lg p-8 border border-purple-500/20 h-[600px] flex items-center justify-center">
        <p className="text-white">Loading candlestick data...</p>
      </div>
    );
  }

  const CustomCandlestick = (props) => {
    const { x, y, width, height, payload } = props;

    if (!payload) return null;

    const candleWidth = width * 0.7; // 70% of bar width
    const wickWidth = 2;
    const xCenter = x + width / 2;

    // Calculate positions
    const highY = y - (payload.high - payload.bodyTop) * height / payload.bodyHeight;
    const lowY = y + height + (payload.bodyBottom - payload.low) * height / payload.bodyHeight;
    const bodyY = y;
    const bodyHeight = height;

    const color = payload.isGreen ? '#22c55e' : '#ef4444';

    return (
      <g>
        {/* Upper wick */}
        <line
          x1={xCenter}
          y1={highY}
          x2={xCenter}
          y2={bodyY}
          stroke={color}
          strokeWidth={wickWidth}
        />
        {/* Lower wick */}
        <line
          x1={xCenter}
          y1={bodyY + bodyHeight}
          x2={xCenter}
          y2={lowY}
          stroke={color}
          strokeWidth={wickWidth}
        />
        {/* Body */}
        <rect
          x={x + (width - candleWidth) / 2}
          y={bodyY}
          width={candleWidth}
          height={Math.max(bodyHeight, 1)}
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </g>
    );
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800/95 backdrop-blur-sm p-4 rounded-lg border border-purple-500/30">
          <p className="text-white font-semibold mb-2">{label}</p>
          <div className="space-y-1 text-sm">
            <p>
              <span className="text-gray-400">Open: </span>
              <span className="text-white font-mono">${data.open.toFixed(2)}</span>
            </p>
            <p>
              <span className="text-gray-400">High: </span>
              <span className="text-green-400 font-mono">${data.high.toFixed(2)}</span>
            </p>
            <p>
              <span className="text-gray-400">Low: </span>
              <span className="text-red-400 font-mono">${data.low.toFixed(2)}</span>
            </p>
            <p>
              <span className="text-gray-400">Close: </span>
              <span className={`font-mono ${data.isGreen ? 'text-green-400' : 'text-red-400'}`}>
                ${data.close.toFixed(2)}
              </span>
            </p>
            <p>
              <span className="text-gray-400">Volume: </span>
              <span className="text-blue-400 font-mono">{(data.volume / 1000).toFixed(2)}K</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const currentCandle = candleData[candleData.length - 1];

  // Safety checks
  if (!currentCandle || !currentCandle.close || !currentCandle.open) {
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-lg p-8 border border-purple-500/20 h-[600px] flex items-center justify-center">
        <p className="text-white">No candlestick data available. OHLC data may not be loaded yet.</p>
      </div>
    );
  }

  const priceChange = currentCandle.close - currentCandle.open;
  const priceChangePercent = (priceChange / currentCandle.open) * 100;

  const isDark = theme === 'dark';

  return (
    <div className={`${isDark ? 'bg-[#131722]' : 'bg-white'} rounded-lg border ${isDark ? 'border-[#2a2e39]' : 'border-gray-200'} overflow-hidden transition-colors duration-300`}>
      {/* Header */}
      <div className={`${isDark ? 'bg-[#1e222d]' : 'bg-gray-50'} px-4 py-3 border-b ${isDark ? 'border-[#2a2e39]' : 'border-gray-200'} transition-colors duration-300`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'} flex items-center space-x-2`}>
              <BarChart2 className="w-5 h-5 text-blue-500" />
              <span>{coin.displaySymbol}/USDT</span>
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'} font-normal`}>Live TradingView Chart</span>
            </h3>
            <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-xs mt-1`}>
              Real-time candlestick chart with technical indicators from TradingView
            </p>
          </div>
        </div>
      </div>

      {/* TradingView Widget Container */}
      <div className={`${isDark ? 'bg-[#131722]' : 'bg-white'} transition-colors duration-300`} style={{ height: '600px' }}>
        <div
          id="tradingview_widget"
          ref={tradingViewRef}
          style={{ height: '100%', width: '100%' }}
        />
      </div>

      {/* Footer */}
      <div className={`${isDark ? 'bg-[#1e222d]' : 'bg-gray-50'} px-4 py-2 border-t ${isDark ? 'border-[#2a2e39]' : 'border-gray-200'} flex items-center justify-between text-xs transition-colors duration-300`}>
        <div className={`flex items-center space-x-4 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
          <span>Powered by TradingView</span>
          <span>•</span>
          <span>Live data from Binance</span>
        </div>
        <div className={`flex items-center space-x-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          <span>📊 Moving Averages</span>
          <span>•</span>
          <span>📈 RSI</span>
          <span>•</span>
          <span>📉 MACD</span>
        </div>
      </div>
    </div>
  );
}
