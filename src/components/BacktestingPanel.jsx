import { useState } from 'react';
import { Play, BarChart2, CheckCircle, XCircle, TrendingUp, AlertCircle } from 'lucide-react';
import { TIMEFRAMES } from '../services/ensemblePredictor';

export default function BacktestingPanel({ historicalData, predictor, coin }) {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('30min');

  const runBacktest = async () => {
    if (!historicalData || !predictor || isRunning) return;

    setIsRunning(true);
    setProgress(0);
    setResults(null);

    try {
      const prices = historicalData.prices.map(p => p.price);
      const volumes = historicalData.volumes.map(v => v.volume);
      const timeframeMinutes = TIMEFRAMES[selectedTimeframe];

      // Calculate how many data points per prediction
      const pointsPerPrediction = Math.max(1, Math.floor(timeframeMinutes / 60));

      // Use 80% of data for backtesting
      const testSize = Math.floor(prices.length * 0.8);
      const predictions = [];
      const actuals = [];
      const errors = [];

      let correctDirections = 0;
      let totalPredictions = 0;

      // Simulate predictions at different points in time
      for (let i = 60; i < testSize - pointsPerPrediction; i += pointsPerPrediction) {
        const historicalPrices = prices.slice(0, i);
        const historicalVolumes = volumes.slice(0, i);

        try {
          // Make prediction using only historical data up to this point
          const prediction = await predictor.predictForTimeframe(
            historicalPrices,
            historicalVolumes,
            selectedTimeframe
          );

          const actualPrice = prices[i + pointsPerPrediction];
          const predictedPrice = prediction.predictedPrice;

          const error = Math.abs(predictedPrice - actualPrice);
          const percentError = (error / actualPrice) * 100;

          predictions.push(predictedPrice);
          actuals.push(actualPrice);
          errors.push(error);

          // Check direction accuracy
          const predictedDirection = predictedPrice > historicalPrices[historicalPrices.length - 1];
          const actualDirection = actualPrice > historicalPrices[historicalPrices.length - 1];

          if (predictedDirection === actualDirection) {
            correctDirections++;
          }
          totalPredictions++;

          // Update progress
          setProgress((i / testSize) * 100);
        } catch (error) {
          console.error('Backtest prediction error:', error);
        }
      }

      // Calculate metrics
      const mae = errors.reduce((a, b) => a + b, 0) / errors.length;
      const rmse = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length);
      const directionAccuracy = (correctDirections / totalPredictions) * 100;

      // Calculate overall accuracy (percentage of predictions within 5% of actual)
      const within5Percent = errors.filter((e, i) => (e / actuals[i]) * 100 < 5).length;
      const overallAccuracy = (within5Percent / totalPredictions) * 100;

      setResults({
        overallAccuracy: overallAccuracy.toFixed(2),
        directionAccuracy: directionAccuracy.toFixed(2),
        mae: mae.toFixed(2),
        rmse: rmse.toFixed(2),
        totalPredictions,
        correctDirections,
        predictions,
        actuals,
        errors,
        timeframe: selectedTimeframe
      });
    } catch (error) {
      console.error('Backtesting error:', error);
      alert('Backtesting failed: ' + error.message);
    } finally {
      setIsRunning(false);
      setProgress(0);
    }
  };

  return (
    <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <BarChart2 className="w-8 h-8 text-purple-400" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Backtesting & Accuracy</h2>
        </div>

        <div className="flex items-center space-x-4">
          <select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            disabled={isRunning}
            className="bg-white/90 dark:bg-white/10 text-gray-900 dark:text-white border border-purple-500/30 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
          >
            {Object.keys(TIMEFRAMES).map((tf) => (
              <option key={tf} value={tf} className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">
                {tf}
              </option>
            ))}
          </select>

          <button
            onClick={runBacktest}
            disabled={isRunning || !predictor || !historicalData}
            className="flex items-center space-x-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-500 text-white px-6 py-2 rounded-lg transition-colors"
          >
            <Play className={`w-5 h-5 ${isRunning ? 'animate-pulse' : ''}`} />
            <span>{isRunning ? 'Running...' : 'Run Backtest'}</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {isRunning && (
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-800 dark:text-gray-300 font-medium mb-2">
            <span>Testing predictions against historical data...</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Results */}
      {results && !isRunning && (
        <div className="space-y-6">
          {/* Main Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-green-500/20 to-green-500/5 rounded-lg p-4 border border-green-500/30">
              <div className="flex items-center space-x-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span className="text-gray-800 dark:text-gray-300 text-sm font-medium">Overall Accuracy</span>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{results.overallAccuracy}%</p>
            </div>

            <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 rounded-lg p-4 border border-blue-500/30">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <span className="text-gray-800 dark:text-gray-300 text-sm font-medium">Direction Accuracy</span>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{results.directionAccuracy}%</p>
              <p className="text-xs text-gray-800 dark:text-gray-400 font-medium mt-1">
                {results.correctDirections}/{results.totalPredictions} correct
              </p>
            </div>

            <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-500/5 rounded-lg p-4 border border-yellow-500/30">
              <div className="flex items-center space-x-2 mb-2">
                <BarChart2 className="w-5 h-5 text-yellow-400" />
                <span className="text-gray-800 dark:text-gray-300 text-sm font-medium">MAE</span>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">${results.mae}</p>
              <p className="text-xs text-gray-800 dark:text-gray-400 font-medium mt-1">Mean Absolute Error</p>
            </div>

            <div className="bg-gradient-to-br from-purple-500/20 to-purple-500/5 rounded-lg p-4 border border-purple-500/30">
              <div className="flex items-center space-x-2 mb-2">
                <BarChart2 className="w-5 h-5 text-purple-400" />
                <span className="text-gray-800 dark:text-gray-300 text-sm font-medium">RMSE</span>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">${results.rmse}</p>
              <p className="text-xs text-gray-800 dark:text-gray-400 font-medium mt-1">Root Mean Square Error</p>
            </div>
          </div>

          {/* Explanation */}
          <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-white/10">
            <h3 className="text-gray-900 dark:text-white font-semibold mb-4">What do these metrics mean?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-purple-400 font-semibold mb-1">Overall Accuracy</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  Percentage of predictions within 5% of the actual price. Higher is better.
                </p>
              </div>
              <div>
                <p className="text-purple-400 font-semibold mb-1">Direction Accuracy</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  How often we correctly predict if price will go up or down. Most important for trading.
                </p>
              </div>
              <div>
                <p className="text-purple-400 font-semibold mb-1">MAE (Mean Absolute Error)</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  Average difference between predicted and actual prices in dollars. Lower is better.
                </p>
              </div>
              <div>
                <p className="text-purple-400 font-semibold mb-1">RMSE (Root Mean Square Error)</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  Similar to MAE but penalizes large errors more heavily. Lower is better.
                </p>
              </div>
            </div>
          </div>

          {/* Performance Interpretation */}
          <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-6 border border-gray-200 dark:border-white/10">
            <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Performance Analysis</h3>
            <div className="space-y-2 text-sm">
              {parseFloat(results.directionAccuracy) > 70 && (
                <p className="text-green-400 flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Excellent direction prediction - model is reliable for trading signals</span>
                </p>
              )}
              {parseFloat(results.directionAccuracy) >= 60 && parseFloat(results.directionAccuracy) <= 70 && (
                <p className="text-yellow-400 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>Good direction prediction - model shows promise but use with caution</span>
                </p>
              )}
              {parseFloat(results.directionAccuracy) < 60 && (
                <p className="text-red-400 flex items-center space-x-2">
                  <XCircle className="w-4 h-4" />
                  <span>Direction prediction needs improvement - avoid relying solely on these predictions</span>
                </p>
              )}

              {parseFloat(results.overallAccuracy) > 60 && (
                <p className="text-green-400 flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>High accuracy - predictions are consistently close to actual prices</span>
                </p>
              )}

              <p className="text-gray-700 dark:text-gray-300 font-medium mt-4">
                Tested on {results.totalPredictions} predictions using the {results.timeframe} timeframe.
                Results may vary based on market conditions and volatility.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Initial State */}
      {!results && !isRunning && (
        <div className="text-center py-12">
          <BarChart2 className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-800 dark:text-gray-400 font-medium mb-2">No backtesting results yet</p>
          <p className="text-gray-700 dark:text-gray-500 text-sm">
            Click "Run Backtest" to validate the model's predictions against historical data
          </p>
        </div>
      )}
    </div>
  );
}
