import { Brain, TrendingUp, TrendingDown, ArrowRight, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { TIMEFRAMES } from '../services/ensemblePredictor';

export default function PredictionPanel({
  predictions,
  selectedTimeframe,
  onTimeframeChange,
  currentPrice,
  isLoading
}) {
  if (isLoading) {
    return (
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20">
        <div className="text-center">
          <Brain className="w-16 h-16 text-purple-500 animate-pulse mx-auto mb-4" />
          <p className="text-gray-900 dark:text-white text-lg">Training AI model and generating predictions...</p>
        </div>
      </div>
    );
  }

  if (!predictions || !predictions[selectedTimeframe]) {
    return (
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <p className="text-gray-900 dark:text-white text-lg">Predictions will be available shortly...</p>
        </div>
      </div>
    );
  }

  const prediction = predictions[selectedTimeframe];
  const isPositive = prediction.changePercent >= 0;

  const getSignalColor = (signal) => {
    switch (signal) {
      case 'BUY': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'SELL': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-600 dark:text-gray-400 border-gray-500/30';
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 75) return 'from-green-500 to-emerald-500';
    if (confidence >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-rose-500';
  };

  return (
    <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-md rounded-lg p-8 border border-purple-500/30 pulse-glow">
      <div className="flex items-center space-x-3 mb-6">
        <Brain className="w-8 h-8 text-purple-400" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">AI Prediction</h2>
      </div>

      {/* Timeframe Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {Object.keys(TIMEFRAMES).map((timeframe) => (
          <button
            key={timeframe}
            onClick={() => onTimeframeChange(timeframe)}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              selectedTimeframe === timeframe
                ? 'bg-purple-500 text-white shadow-lg'
                : 'bg-white/90 dark:bg-white/10 text-gray-900 dark:text-gray-300 hover:bg-white/20'
            }`}
          >
            {timeframe}
          </button>
        ))}
      </div>

      {/* Main Prediction Display */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Price Prediction */}
        <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Current Price</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white font-mono">
                ${currentPrice?.toFixed(2) || '--'}
              </p>
            </div>
            <ArrowRight className="w-8 h-8 text-purple-400" />
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Predicted Price</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white font-mono">
                ${prediction.predictedPrice.toFixed(2)}
              </p>
            </div>
          </div>

          <div className={`flex items-center justify-center space-x-2 p-3 rounded-lg ${
            isPositive ? 'bg-green-500/20' : 'bg-red-500/20'
          }`}>
            {isPositive ? (
              <TrendingUp className="w-6 h-6 text-green-400" />
            ) : (
              <TrendingDown className="w-6 h-6 text-red-400" />
            )}
            <span className={`text-xl font-bold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
              {isPositive ? '+' : ''}{prediction.changePercent.toFixed(2)}%
            </span>
            <span className="text-gray-300">
              (${Math.abs(prediction.priceChange).toFixed(2)})
            </span>
          </div>
        </div>

        {/* Confidence & Signal */}
        <div className="bg-gray-50 dark:bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-gray-200 dark:border-white/10 transition-colors">
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-700 dark:text-gray-400 font-medium">Confidence</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {Math.round(prediction.confidence)}%
              </span>
            </div>
            <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full bg-gradient-to-r ${getConfidenceColor(prediction.confidence)}`}
                style={{ width: `${prediction.confidence}%` }}
              />
            </div>
          </div>

          <div className="flex justify-center">
            <div className={`px-8 py-4 rounded-lg font-bold text-2xl border-2 ${getSignalColor(prediction.signal)}`}>
              {prediction.signal === 'BUY' && '🟢'}
              {prediction.signal === 'SELL' && '🔴'}
              {prediction.signal === 'HOLD' && '⚪'}
              {' '}{prediction.signal}
            </div>
          </div>
        </div>
      </div>

      {/* Price Range */}
      <div className="bg-gray-50 dark:bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-gray-200 dark:border-white/10 mb-6 transition-colors">
        <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Price Range Forecast</h3>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-700 dark:text-gray-400 font-medium">
            Low: ${prediction.priceRange.low.toFixed(2)}
          </span>
          <span className="text-sm text-gray-900 dark:text-white font-bold">
            Mid: ${prediction.priceRange.mid.toFixed(2)}
          </span>
          <span className="text-sm text-gray-700 dark:text-gray-400 font-medium">
            High: ${prediction.priceRange.high.toFixed(2)}
          </span>
        </div>
        <div className="relative w-full h-3 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 rounded-full">
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg border-2 border-purple-500"
            style={{
              left: `${((prediction.predictedPrice - prediction.priceRange.low) /
                (prediction.priceRange.high - prediction.priceRange.low)) * 100}%`
            }}
          />
        </div>
      </div>

      {/* Supporting Factors */}
      <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-white/10">
        <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Supporting Factors</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {prediction.supportingFactors.map((factor, index) => (
            <div
              key={index}
              className="flex items-start space-x-2 text-sm"
            >
              {factor.bullish === true && <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />}
              {factor.bullish === false && <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
              {factor.bullish === null && <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />}
              <span className={
                factor.bullish === true ? 'text-green-300' :
                factor.bullish === false ? 'text-red-300' :
                'text-yellow-300'
              }>
                {factor.text}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Model Breakdown */}
      {prediction.breakdown && (
        <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-white/10 mt-6">
          <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Model Breakdown</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {prediction.breakdown.lstm && (
              <div className="text-center">
                <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">LSTM</p>
                <p className="text-gray-900 dark:text-white font-mono text-sm">${prediction.breakdown.lstm.price.toFixed(2)}</p>
                <p className="text-purple-400 text-xs">{(prediction.breakdown.lstm.weight * 100).toFixed(0)}%</p>
              </div>
            )}
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Technical</p>
              <p className="text-gray-900 dark:text-white font-mono text-sm">${prediction.breakdown.technical.price.toFixed(2)}</p>
              <p className="text-purple-400 text-xs">{(prediction.breakdown.technical.weight * 100).toFixed(0)}%</p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Linear</p>
              <p className="text-gray-900 dark:text-white font-mono text-sm">${prediction.breakdown.linear.price.toFixed(2)}</p>
              <p className="text-purple-400 text-xs">{(prediction.breakdown.linear.weight * 100).toFixed(0)}%</p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-400 text-xs mb-1">Volume</p>
              <p className="text-gray-900 dark:text-white font-mono text-sm">${prediction.breakdown.volume.price.toFixed(2)}</p>
              <p className="text-purple-400 text-xs">{(prediction.breakdown.volume.weight * 100).toFixed(0)}%</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
