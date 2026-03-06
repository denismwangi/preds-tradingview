/**
 * Machine Learning Prediction Service
 * Uses TensorFlow.js for LSTM-based price predictions
 */

import * as tf from '@tensorflow/tfjs';
import { calculateEMA, calculateRSI, calculateMACD, calculateVolatility } from '../utils/technicalIndicators.js';

class MLPredictor {
  constructor() {
    this.model = null;
    this.isTraining = false;
    this.trainingHistory = null;
    this.scaler = { min: 0, max: 0 };
    this.sequenceLength = 60;
    this.featureCount = 6; // price, volume, rsi, macd, ema12, volatility
  }

  /**
   * Normalize data using min-max scaling
   */
  normalizeData(data) {
    const min = Math.min(...data);
    const max = Math.max(...data);
    this.scaler = { min, max };
    return data.map(val => (val - min) / (max - min || 1));
  }

  /**
   * Denormalize predictions back to original scale
   */
  denormalizeData(normalizedData) {
    const { min, max } = this.scaler;
    return normalizedData.map(val => val * (max - min) + min);
  }

  /**
   * Prepare features for ML model
   */
  prepareFeatures(prices, volumes) {
    const rsi = calculateRSI(prices).values;
    const macd = calculateMACD(prices).macd;
    const ema12 = calculateEMA(prices, 12);
    const volatility = [];

    for (let i = 20; i < prices.length; i++) {
      volatility.push(calculateVolatility(prices.slice(0, i + 1), 20));
    }

    // Align all arrays to the shortest length
    const minLength = Math.min(
      prices.length,
      volumes.length,
      rsi.length,
      macd.length,
      ema12.length,
      volatility.length
    );

    const offset = prices.length - minLength;

    return {
      prices: prices.slice(offset),
      volumes: volumes.slice(volumes.length - minLength),
      rsi: rsi.slice(rsi.length - minLength),
      macd: macd.slice(macd.length - minLength),
      ema12: ema12.slice(ema12.length - minLength),
      volatility: volatility.slice(volatility.length - minLength)
    };
  }

  /**
   * Create sequences for LSTM training
   */
  createSequences(features, sequenceLength) {
    const sequences = [];
    const targets = [];

    const { prices, volumes, rsi, macd, ema12, volatility } = features;

    // Normalize each feature
    const normalizedPrices = this.normalizeData(prices);
    const normalizedVolumes = this.normalizeData(volumes);
    const normalizedRSI = rsi.map(v => v / 100);
    const normalizedMACD = this.normalizeData(macd);
    const normalizedEMA = this.normalizeData(ema12);
    const normalizedVol = this.normalizeData(volatility);

    for (let i = sequenceLength; i < normalizedPrices.length; i++) {
      const sequence = [];

      for (let j = i - sequenceLength; j < i; j++) {
        sequence.push([
          normalizedPrices[j],
          normalizedVolumes[j],
          normalizedRSI[j] || 0.5,
          normalizedMACD[j] || 0,
          normalizedEMA[j],
          normalizedVol[j] || 0
        ]);
      }

      sequences.push(sequence);
      targets.push(normalizedPrices[i]);
    }

    return { sequences, targets };
  }

  /**
   * Build LSTM model architecture
   */
  buildModel() {
    const model = tf.sequential();

    // Input: [sequence_length, features]
    model.add(tf.layers.lstm({
      units: 50,
      returnSequences: true,
      inputShape: [this.sequenceLength, this.featureCount]
    }));

    model.add(tf.layers.dropout({ rate: 0.2 }));

    model.add(tf.layers.lstm({
      units: 50,
      returnSequences: false
    }));

    model.add(tf.layers.dropout({ rate: 0.2 }));

    model.add(tf.layers.dense({ units: 25, activation: 'relu' }));

    model.add(tf.layers.dense({ units: 1 }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    return model;
  }

  /**
   * Train the LSTM model
   */
  async train(prices, volumes, options = {}) {
    if (this.isTraining) {
      throw new Error('Model is already training');
    }

    const {
      epochs = 50,
      batchSize = 32,
      validationSplit = 0.2,
      onEpochEnd = null
    } = options;

    try {
      this.isTraining = true;

      // Prepare features
      const features = this.prepareFeatures(prices, volumes);

      if (features.prices.length < this.sequenceLength + 10) {
        throw new Error('Insufficient data for training. Need at least 70 data points.');
      }

      // Create sequences
      const { sequences, targets } = this.createSequences(features, this.sequenceLength);

      // Convert to tensors
      const xTrain = tf.tensor3d(sequences);
      const yTrain = tf.tensor2d(targets, [targets.length, 1]);

      // Build model if not exists
      if (!this.model) {
        this.model = this.buildModel();
      }

      // Train model
      const history = await this.model.fit(xTrain, yTrain, {
        epochs,
        batchSize,
        validationSplit,
        shuffle: true,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            if (onEpochEnd) {
              onEpochEnd(epoch, logs);
            }
          }
        }
      });

      this.trainingHistory = history;

      // Cleanup tensors
      xTrain.dispose();
      yTrain.dispose();

      return {
        success: true,
        finalLoss: history.history.loss[history.history.loss.length - 1],
        finalMae: history.history.mae[history.history.mae.length - 1],
        epochs: history.epoch.length
      };
    } catch (error) {
      console.error('Training error:', error);
      throw error;
    } finally {
      this.isTraining = false;
    }
  }

  /**
   * Make prediction for future price
   */
  async predict(prices, volumes, stepsAhead = 1) {
    if (!this.model) {
      throw new Error('Model not trained. Call train() first.');
    }

    try {
      // Prepare features
      const features = this.prepareFeatures(prices, volumes);

      // Get last sequence
      const { prices: p, volumes: v, rsi, macd, ema12, volatility } = features;

      if (p.length < this.sequenceLength) {
        throw new Error('Insufficient data for prediction');
      }

      // Normalize
      const normalizedPrices = this.normalizeData(p);
      const normalizedVolumes = this.normalizeData(v);
      const normalizedRSI = rsi.map(val => val / 100);
      const normalizedMACD = this.normalizeData(macd);
      const normalizedEMA = this.normalizeData(ema12);
      const normalizedVol = this.normalizeData(volatility);

      const predictions = [];
      let currentSequence = [];

      // Build initial sequence
      for (let i = normalizedPrices.length - this.sequenceLength; i < normalizedPrices.length; i++) {
        currentSequence.push([
          normalizedPrices[i],
          normalizedVolumes[i],
          normalizedRSI[i] || 0.5,
          normalizedMACD[i] || 0,
          normalizedEMA[i],
          normalizedVol[i] || 0
        ]);
      }

      // Make multi-step predictions
      for (let step = 0; step < stepsAhead; step++) {
        const inputTensor = tf.tensor3d([currentSequence]);
        const predictionTensor = this.model.predict(inputTensor);
        const predictionValue = (await predictionTensor.data())[0];

        predictions.push(predictionValue);

        // Update sequence for next prediction
        if (step < stepsAhead - 1) {
          currentSequence.shift();
          currentSequence.push([
            predictionValue,
            normalizedVolumes[normalizedVolumes.length - 1], // Use last volume
            normalizedRSI[normalizedRSI.length - 1] || 0.5,
            normalizedMACD[normalizedMACD.length - 1] || 0,
            normalizedEMA[normalizedEMA.length - 1],
            normalizedVol[normalizedVol.length - 1] || 0
          ]);
        }

        inputTensor.dispose();
        predictionTensor.dispose();
      }

      // Denormalize predictions
      const denormalizedPredictions = this.denormalizeData(predictions);

      return denormalizedPredictions;
    } catch (error) {
      console.error('Prediction error:', error);
      throw error;
    }
  }

  /**
   * Linear Regression prediction (simpler fallback)
   */
  predictLinearRegression(prices, stepsAhead = 1) {
    if (prices.length < 10) {
      return prices[prices.length - 1];
    }

    // Use last 30 points for trend
    const recentPrices = prices.slice(-30);
    const n = recentPrices.length;

    // Calculate linear regression
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumX2 = 0;

    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += recentPrices[i];
      sumXY += i * recentPrices[i];
      sumX2 += i * i;
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Predict future value
    const futureX = n + stepsAhead - 1;
    const prediction = slope * futureX + intercept;

    return prediction;
  }

  /**
   * Get model summary
   */
  getModelSummary() {
    if (!this.model) return null;

    return {
      layers: this.model.layers.length,
      parameters: this.model.countParams(),
      inputShape: [this.sequenceLength, this.featureCount],
      trainingHistory: this.trainingHistory
    };
  }

  /**
   * Dispose model and free memory
   */
  dispose() {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    this.trainingHistory = null;
  }
}

export default MLPredictor;
