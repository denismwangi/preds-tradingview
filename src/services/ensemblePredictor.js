/**
 * Ensemble Prediction System
 * Combines multiple prediction methods for better accuracy
 */

import MLPredictor from './mlPredictor.js';
import { analyzeTechnicals } from '../utils/technicalIndicators.js';

// Prediction timeframes in minutes
export const TIMEFRAMES = {
  '15min': 15,
  '30min': 30,
  '1hour': 60,
  '3hours': 180,
  '6hours': 360,
  '12hours': 720,
  '24hours': 1440,
  '3days': 4320,
  '7days': 10080
};

class EnsemblePredictor {
  constructor() {
    this.mlPredictor = new MLPredictor();
    this.isTrained = false;
    this.weights = {
      lstm: 0.40,
      technical: 0.30,
      linearRegression: 0.20,
      volume: 0.10
    };
  }

  /**
   * Train the ensemble model
   */
  async train(prices, volumes, options = {}) {
    try {
      console.log('Training ensemble model...');
      const result = await this.mlPredictor.train(prices, volumes, options);
      this.isTrained = true;
      console.log('Training complete:', result);
      return result;
    } catch (error) {
      console.error('Ensemble training error:', error);
      this.isTrained = false;
      throw error;
    }
  }

  /**
   * Technical Analysis based prediction
   */
  predictFromTechnicalAnalysis(prices, volumes, timeframeMinutes) {
    const analysis = analyzeTechnicals(prices, volumes);
    const currentPrice = prices[prices.length - 1];

    // Calculate prediction based on signals
    let priceChange = 0;

    // RSI contribution
    if (analysis.rsi.signal === 'oversold') {
      priceChange += 0.02; // 2% increase expected
    } else if (analysis.rsi.signal === 'overbought') {
      priceChange -= 0.02; // 2% decrease expected
    }

    // MACD contribution
    if (analysis.macd.crossover === 'bullish') {
      priceChange += 0.015;
    } else if (analysis.macd.crossover === 'bearish') {
      priceChange -= 0.015;
    }

    // Bollinger Bands contribution
    if (analysis.bollingerBands.current?.position === 'below') {
      priceChange += 0.01; // Bounce expected
    } else if (analysis.bollingerBands.current?.position === 'above') {
      priceChange -= 0.01; // Pullback expected
    }

    // Overall signal strength
    const strengthFactor = analysis.strength / 100;
    priceChange *= (1 + strengthFactor);

    // Scale by timeframe (longer timeframes = larger moves)
    const timeframeFactor = Math.log(timeframeMinutes / 30 + 1);
    priceChange *= timeframeFactor;

    const predictedPrice = currentPrice * (1 + priceChange);

    return {
      price: predictedPrice,
      change: priceChange * 100,
      analysis,
      factors: {
        rsi: analysis.rsi.signal,
        macd: analysis.macd.crossover,
        bollingerBands: analysis.bollingerBands.current?.position,
        overallSignal: analysis.overallSignal
      }
    };
  }

  /**
   * Volume-based prediction
   */
  predictFromVolume(prices, volumes, volumeAnalysis) {
    const currentPrice = prices[prices.length - 1];
    let priceChange = 0;

    // High volume often indicates continuation
    if (volumeAnalysis.spike) {
      const recentTrend = prices[prices.length - 1] - prices[prices.length - 10];
      priceChange = recentTrend > 0 ? 0.01 : -0.01;
    }

    // Volume trend
    if (volumeAnalysis.trend === 'increasing') {
      priceChange += 0.005;
    } else if (volumeAnalysis.trend === 'decreasing') {
      priceChange -= 0.005;
    }

    return {
      price: currentPrice * (1 + priceChange),
      change: priceChange * 100,
      factors: {
        volumeRatio: volumeAnalysis.ratio,
        volumeTrend: volumeAnalysis.trend,
        spike: volumeAnalysis.spike
      }
    };
  }

  /**
   * Calculate prediction confidence
   */
  calculateConfidence(predictions, analysis, historicalAccuracy = null) {
    let confidence = 50; // Base confidence

    // Model agreement
    const prices = Object.values(predictions).map(p => p.price);
    const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
    const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length;
    const stdDev = Math.sqrt(variance);
    const cvPercentage = (stdDev / mean) * 100;

    // Low variance = high agreement = high confidence
    if (cvPercentage < 1) confidence += 20;
    else if (cvPercentage < 2) confidence += 10;
    else if (cvPercentage > 5) confidence -= 20;

    // Technical analysis strength
    if (analysis.strength > 70) confidence += 15;
    else if (analysis.strength > 50) confidence += 10;
    else if (analysis.strength < 30) confidence -= 10;

    // Volatility factor (lower volatility = higher confidence)
    if (analysis.volatility < 1) confidence += 10;
    else if (analysis.volatility > 3) confidence -= 15;

    // Historical accuracy (if available)
    if (historicalAccuracy) {
      const accuracyBonus = (historicalAccuracy - 50) * 0.3;
      confidence += accuracyBonus;
    }

    // Clamp confidence between 0 and 100
    return Math.max(0, Math.min(100, confidence));
  }

  /**
   * Generate supporting factors for prediction
   */
  generateSupportingFactors(technicalPrediction, volumePrediction) {
    const factors = [];
    const { analysis } = technicalPrediction;

    // RSI factors
    if (analysis.rsi.signal === 'oversold') {
      factors.push({ text: 'RSI indicating oversold conditions', bullish: true });
    } else if (analysis.rsi.signal === 'overbought') {
      factors.push({ text: 'RSI indicating overbought conditions', bullish: false });
    }

    // MACD factors
    if (analysis.macd.crossover === 'bullish') {
      factors.push({ text: 'MACD bullish crossover detected', bullish: true });
    } else if (analysis.macd.crossover === 'bearish') {
      factors.push({ text: 'MACD bearish crossover detected', bullish: false });
    }

    // Bollinger Bands
    if (analysis.bollingerBands.current?.position === 'below') {
      factors.push({ text: 'Price below lower Bollinger Band', bullish: true });
    } else if (analysis.bollingerBands.current?.position === 'above') {
      factors.push({ text: 'Price above upper Bollinger Band', bullish: false });
    }

    // Volume
    if (volumePrediction.factors.spike) {
      factors.push({ text: 'Volume spike detected', bullish: null });
    }
    if (volumePrediction.factors.volumeTrend === 'increasing') {
      factors.push({ text: 'Volume trending upward', bullish: true });
    }

    // Support/Resistance
    if (analysis.supportResistance.support.length > 0) {
      const strongSupport = analysis.supportResistance.support[0];
      factors.push({ text: `Strong support at $${strongSupport.price.toFixed(2)}`, bullish: true });
    }
    if (analysis.supportResistance.resistance.length > 0) {
      const strongResistance = analysis.supportResistance.resistance[0];
      factors.push({ text: `Resistance at $${strongResistance.price.toFixed(2)}`, bullish: false });
    }

    // Crossovers
    if (analysis.crossover.type === 'golden_cross') {
      factors.push({ text: 'Golden Cross pattern detected', bullish: true });
    } else if (analysis.crossover.type === 'death_cross') {
      factors.push({ text: 'Death Cross pattern detected', bullish: false });
    }

    return factors;
  }

  /**
   * Make ensemble prediction for a specific timeframe
   */
  async predictForTimeframe(prices, volumes, timeframeName, historicalAccuracy = null) {
    const timeframeMinutes = TIMEFRAMES[timeframeName];
    const currentPrice = prices[prices.length - 1];

    try {
      // 1. LSTM Prediction (40% weight)
      let lstmPrediction = { price: currentPrice, available: false };
      if (this.isTrained) {
        try {
          const stepsAhead = Math.max(1, Math.floor(timeframeMinutes / 60));
          const predictions = await this.mlPredictor.predict(prices, volumes, stepsAhead);
          lstmPrediction = {
            price: predictions[predictions.length - 1],
            available: true
          };
        } catch (error) {
          console.warn('LSTM prediction failed:', error);
        }
      }

      // 2. Technical Analysis (30% weight)
      const technicalPrediction = this.predictFromTechnicalAnalysis(prices, volumes, timeframeMinutes);

      // 3. Linear Regression (20% weight)
      const stepsAhead = Math.max(1, Math.floor(timeframeMinutes / 60));
      const linearPrice = this.mlPredictor.predictLinearRegression(prices, stepsAhead);
      const linearPrediction = {
        price: linearPrice,
        change: ((linearPrice - currentPrice) / currentPrice) * 100
      };

      // 4. Volume Analysis (10% weight)
      const volumePrediction = this.predictFromVolume(
        prices,
        volumes,
        technicalPrediction.analysis.volume
      );

      // Combine predictions using weighted ensemble
      const predictions = {
        lstm: lstmPrediction,
        technical: technicalPrediction,
        linear: linearPrediction,
        volume: volumePrediction
      };

      let ensemblePrice = 0;
      let totalWeight = 0;

      if (lstmPrediction.available) {
        ensemblePrice += lstmPrediction.price * this.weights.lstm;
        totalWeight += this.weights.lstm;
      }

      ensemblePrice += technicalPrediction.price * this.weights.technical;
      ensemblePrice += linearPrediction.price * this.weights.linearRegression;
      ensemblePrice += volumePrediction.price * this.weights.volume;
      totalWeight += this.weights.technical + this.weights.linearRegression + this.weights.volume;

      // Normalize by total weight
      ensemblePrice /= totalWeight;

      // Calculate price range (confidence intervals)
      const allPrices = [
        lstmPrediction.available ? lstmPrediction.price : null,
        technicalPrediction.price,
        linearPrediction.price,
        volumePrediction.price
      ].filter(p => p !== null);

      const minPrice = Math.min(...allPrices);
      const maxPrice = Math.max(...allPrices);

      // Calculate confidence
      const confidence = this.calculateConfidence(
        predictions,
        technicalPrediction.analysis,
        historicalAccuracy
      );

      // Generate signal
      const priceChange = ensemblePrice - currentPrice;
      const changePercent = (priceChange / currentPrice) * 100;
      let signal = 'HOLD';
      if (changePercent > 0.5) signal = 'BUY';
      else if (changePercent < -0.5) signal = 'SELL';

      // Generate supporting factors
      const supportingFactors = this.generateSupportingFactors(technicalPrediction, volumePrediction);

      return {
        timeframe: timeframeName,
        timeframeMinutes,
        currentPrice,
        predictedPrice: ensemblePrice,
        priceChange,
        changePercent,
        priceRange: {
          low: minPrice,
          mid: ensemblePrice,
          high: maxPrice
        },
        confidence,
        signal,
        supportingFactors,
        breakdown: {
          lstm: lstmPrediction.available ? {
            price: lstmPrediction.price,
            weight: this.weights.lstm
          } : null,
          technical: {
            price: technicalPrediction.price,
            weight: this.weights.technical
          },
          linear: {
            price: linearPrediction.price,
            weight: this.weights.linearRegression
          },
          volume: {
            price: volumePrediction.price,
            weight: this.weights.volume
          }
        },
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Prediction error for ${timeframeName}:`, error);
      throw error;
    }
  }

  /**
   * Generate predictions for all timeframes
   */
  async predictAllTimeframes(prices, volumes, historicalAccuracy = null) {
    const predictions = {};

    for (const [name, _] of Object.entries(TIMEFRAMES)) {
      try {
        predictions[name] = await this.predictForTimeframe(
          prices,
          volumes,
          name,
          historicalAccuracy ? historicalAccuracy[name] : null
        );
      } catch (error) {
        console.error(`Failed to predict ${name}:`, error);
        predictions[name] = null;
      }
    }

    return predictions;
  }

  /**
   * Dispose and cleanup
   */
  dispose() {
    this.mlPredictor.dispose();
    this.isTrained = false;
  }
}

export default EnsemblePredictor;
