import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Activity, BarChart3, Gauge } from 'lucide-react';
import { analyzeTechnicals } from '../utils/technicalIndicators';

export default function TechnicalIndicators({ historicalData, side }) {
  const analysis = useMemo(() => {
    if (!historicalData) return null;

    const prices = historicalData.prices.map(p => p.price);
    const volumes = historicalData.volumes.map(v => v.volume);

    return analyzeTechnicals(prices, volumes);
  }, [historicalData]);

  if (!analysis) {
    return null;
  }

  const IndicatorCard = ({ title, icon: Icon, children }) => (
    <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-4 border border-gray-200 dark:border-purple-500/20 shadow-lg dark:shadow-none transition-colors">
      <div className="flex items-center space-x-2 mb-3">
        <Icon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <h3 className="text-gray-900 dark:text-gray-900 dark:text-white font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  );

  const SignalBadge = ({ signal }) => {
    const colors = {
      bullish: 'bg-green-500/20 text-green-400 border-green-500/30',
      bearish: 'bg-red-500/20 text-red-400 border-red-500/30',
      neutral: 'bg-gray-500/20 text-gray-600 dark:text-gray-400 border-gray-500/30',
      oversold: 'bg-green-500/20 text-green-400 border-green-500/30',
      overbought: 'bg-red-500/20 text-red-400 border-red-500/30'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${colors[signal] || colors.neutral}`}>
        {signal.toUpperCase()}
      </span>
    );
  };

  // Left sidebar indicators
  if (side === 'left') {
    return (
      <>
        {/* RSI */}
        <IndicatorCard title="RSI (14)" icon={Gauge}>
          <div className="text-center mb-3">
            <div className="text-4xl font-bold text-gray-900 dark:text-gray-900 dark:text-white font-mono">
              {analysis.rsi.current?.toFixed(1) || '--'}
            </div>
          </div>
          <div className="relative h-3 bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 rounded-full mb-3">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-gray-900 dark:bg-white rounded-full shadow-lg"
              style={{ left: `${analysis.rsi.current || 50}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-600 dark:text-gray-600 dark:text-gray-400 mb-2">
            <span>0</span>
            <span>30</span>
            <span>70</span>
            <span>100</span>
          </div>
          <div className="flex justify-center">
            <SignalBadge signal={analysis.rsi.signal} />
          </div>
        </IndicatorCard>

        {/* Volume */}
        <IndicatorCard title="Volume Analysis" icon={BarChart3}>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-600 dark:text-gray-400">Ratio</span>
                <span className="text-gray-900 dark:text-gray-900 dark:text-white font-bold">
                  {analysis.volume.ratio.toFixed(2)}x
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                  style={{ width: `${Math.min(100, analysis.volume.ratio * 50)}%` }}
                />
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Trend</span>
              <SignalBadge signal={analysis.volume.trend} />
            </div>
            {analysis.volume.spike && (
              <div className="bg-yellow-500/20 border border-yellow-500/30 rounded p-2 text-center">
                <span className="text-yellow-400 text-xs font-bold">⚠️ VOLUME SPIKE</span>
              </div>
            )}
          </div>
        </IndicatorCard>

        {/* Overall Trend */}
        <IndicatorCard title="Overall Trend" icon={TrendingUp}>
          <div className="text-center mb-3">
            {analysis.overallSignal === 'bullish' ? (
              <TrendingUp className="w-12 h-12 text-green-500 mx-auto" />
            ) : analysis.overallSignal === 'bearish' ? (
              <TrendingDown className="w-12 h-12 text-red-500 mx-auto" />
            ) : (
              <Activity className="w-12 h-12 text-gray-500 mx-auto" />
            )}
          </div>
          <div className="flex justify-center mb-3">
            <SignalBadge signal={analysis.overallSignal} />
          </div>
          <div className="text-center">
            <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Signal Strength</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {analysis.strength.toFixed(0)}%
            </div>
          </div>
        </IndicatorCard>
      </>
    );
  }

  // Right sidebar indicators
  return (
    <>
      {/* MACD */}
      <IndicatorCard title="MACD" icon={Activity}>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Line</span>
            <span className="text-gray-900 dark:text-white font-mono">
              {analysis.macd.current?.macd.toFixed(2) || '--'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Signal</span>
            <span className="text-gray-900 dark:text-white font-mono">
              {analysis.macd.current?.signal.toFixed(2) || '--'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Histogram</span>
            <span className={`font-mono ${analysis.macd.current?.histogram >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {analysis.macd.current?.histogram.toFixed(2) || '--'}
            </span>
          </div>
          <div className="pt-2 flex justify-center">
            <SignalBadge signal={analysis.macd.crossover} />
          </div>
        </div>
      </IndicatorCard>

      {/* Bollinger Bands */}
      <IndicatorCard title="Bollinger Bands" icon={Gauge}>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Upper</span>
            <span className="text-red-400 font-mono">
              ${analysis.bollingerBands.current?.upper.toFixed(2) || '--'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Middle</span>
            <span className="text-yellow-400 font-mono">
              ${analysis.bollingerBands.current?.middle.toFixed(2) || '--'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Lower</span>
            <span className="text-green-400 font-mono">
              ${analysis.bollingerBands.current?.lower.toFixed(2) || '--'}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2">
            <span className="text-gray-600 dark:text-gray-400 text-sm">Width</span>
            <span className="text-gray-900 dark:text-white font-mono text-sm">
              {(analysis.bollingerBands.current?.width * 100).toFixed(2)}%
            </span>
          </div>
          <div className="pt-2 flex justify-center">
            <SignalBadge signal={analysis.bollingerBands.current?.position || 'middle'} />
          </div>
        </div>
      </IndicatorCard>

      {/* Support & Resistance */}
      <IndicatorCard title="Support & Resistance" icon={BarChart3}>
        <div className="space-y-3">
          <div>
            <div className="text-gray-600 dark:text-gray-400 text-xs mb-2">Resistance Levels</div>
            {analysis.supportResistance.resistance.slice(0, 2).map((level, i) => (
              <div key={i} className="flex justify-between text-sm mb-1">
                <span className="text-red-400">R{i + 1}</span>
                <span className="text-gray-900 dark:text-white font-mono">
                  ${level.price.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div>
            <div className="text-gray-600 dark:text-gray-400 text-xs mb-2">Support Levels</div>
            {analysis.supportResistance.support.slice(0, 2).map((level, i) => (
              <div key={i} className="flex justify-between text-sm mb-1">
                <span className="text-green-400">S{i + 1}</span>
                <span className="text-gray-900 dark:text-white font-mono">
                  ${level.price.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </IndicatorCard>
    </>
  );
}
