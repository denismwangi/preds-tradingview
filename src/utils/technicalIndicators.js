/**
 * Technical Analysis Indicators
 * Implementation of common technical indicators for crypto analysis
 */

/**
 * Calculate Simple Moving Average (SMA)
 */
export function calculateSMA(data, period) {
  if (data.length < period) return [];

  const sma = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0);
    sma.push(sum / period);
  }
  return sma;
}

/**
 * Calculate Exponential Moving Average (EMA)
 */
export function calculateEMA(data, period) {
  if (data.length < period) return [];

  const ema = [];
  const multiplier = 2 / (period + 1);

  // Start with SMA for first value
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i];
  }
  ema.push(sum / period);

  // Calculate EMA for rest
  for (let i = period; i < data.length; i++) {
    const value = (data[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1];
    ema.push(value);
  }

  return ema;
}

/**
 * Calculate Relative Strength Index (RSI)
 */
export function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) {
    return { values: [], current: null, signal: 'neutral' };
  }

  const changes = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  const gains = changes.map(c => c > 0 ? c : 0);
  const losses = changes.map(c => c < 0 ? Math.abs(c) : 0);

  const rsiValues = [];
  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;

    const rs = avgGain / (avgLoss || 0.001);
    const rsi = 100 - (100 / (1 + rs));
    rsiValues.push(rsi);
  }

  const current = rsiValues[rsiValues.length - 1];
  let signal = 'neutral';
  if (current > 70) signal = 'overbought';
  else if (current < 30) signal = 'oversold';

  return { values: rsiValues, current, signal };
}

/**
 * Calculate MACD (Moving Average Convergence Divergence)
 */
export function calculateMACD(prices, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
  if (prices.length < slowPeriod) {
    return { macd: [], signal: [], histogram: [], current: null, crossover: 'neutral' };
  }

  const fastEMA = calculateEMA(prices, fastPeriod);
  const slowEMA = calculateEMA(prices, slowPeriod);

  // Align arrays (fastEMA is longer)
  const offset = fastEMA.length - slowEMA.length;
  const macdLine = slowEMA.map((val, i) => fastEMA[i + offset] - val);

  const signalLine = calculateEMA(macdLine, signalPeriod);

  // Align MACD and signal
  const signalOffset = macdLine.length - signalLine.length;
  const histogram = signalLine.map((val, i) => macdLine[i + signalOffset] - val);

  const currentMACD = macdLine[macdLine.length - 1];
  const currentSignal = signalLine[signalLine.length - 1];
  const currentHist = histogram[histogram.length - 1];
  const prevHist = histogram[histogram.length - 2];

  let crossover = 'neutral';
  if (currentHist > 0 && prevHist <= 0) crossover = 'bullish';
  else if (currentHist < 0 && prevHist >= 0) crossover = 'bearish';

  return {
    macd: macdLine,
    signal: signalLine,
    histogram,
    current: { macd: currentMACD, signal: currentSignal, histogram: currentHist },
    crossover
  };
}

/**
 * Calculate Bollinger Bands
 */
export function calculateBollingerBands(prices, period = 20, stdDev = 2) {
  if (prices.length < period) {
    return { upper: [], middle: [], lower: [], width: [], current: null };
  }

  const sma = calculateSMA(prices, period);
  const upper = [];
  const lower = [];
  const width = [];

  for (let i = period - 1; i < prices.length; i++) {
    const slice = prices.slice(i - period + 1, i + 1);
    const mean = sma[i - period + 1];
    const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
    const std = Math.sqrt(variance);

    upper.push(mean + stdDev * std);
    lower.push(mean - stdDev * std);
    width.push((upper[upper.length - 1] - lower[lower.length - 1]) / mean);
  }

  const currentPrice = prices[prices.length - 1];
  const currentUpper = upper[upper.length - 1];
  const currentMiddle = sma[sma.length - 1];
  const currentLower = lower[lower.length - 1];
  const currentWidth = width[width.length - 1];

  let position = 'middle';
  if (currentPrice > currentUpper) position = 'above';
  else if (currentPrice < currentLower) position = 'below';

  return {
    upper,
    middle: sma,
    lower,
    width,
    current: { upper: currentUpper, middle: currentMiddle, lower: currentLower, width: currentWidth, position }
  };
}

/**
 * Calculate Support and Resistance levels
 */
export function calculateSupportResistance(prices, ohlc = null) {
  if (prices.length < 20) return { support: [], resistance: [] };

  const levels = [];
  const window = 10;

  // Find local maxima and minima
  for (let i = window; i < prices.length - window; i++) {
    const slice = prices.slice(i - window, i + window + 1);
    const price = prices[i];

    const isMax = slice.every(p => p <= price);
    const isMin = slice.every(p => p >= price);

    if (isMax) levels.push({ price, type: 'resistance' });
    if (isMin) levels.push({ price, type: 'support' });
  }

  // Cluster similar levels
  const support = [];
  const resistance = [];
  const threshold = 0.02; // 2% price similarity

  levels.forEach(level => {
    const list = level.type === 'support' ? support : resistance;
    const existing = list.find(l => Math.abs(l.price - level.price) / level.price < threshold);

    if (existing) {
      existing.count++;
      existing.price = (existing.price + level.price) / 2;
    } else {
      list.push({ price: level.price, count: 1 });
    }
  });

  // Sort by strength (count)
  support.sort((a, b) => b.count - a.count);
  resistance.sort((a, b) => b.count - a.count);

  return {
    support: support.slice(0, 3),
    resistance: resistance.slice(0, 3)
  };
}

/**
 * Calculate Volume Analysis
 */
export function calculateVolumeAnalysis(volumes, period = 20) {
  if (volumes.length < period) {
    return { avgVolume: 0, ratio: 1, trend: 'neutral', spike: false };
  }

  const recentVolumes = volumes.slice(-period);
  const avgVolume = recentVolumes.reduce((a, b) => a + b, 0) / period;
  const currentVolume = volumes[volumes.length - 1];
  const ratio = currentVolume / avgVolume;

  // Calculate trend
  const firstHalf = recentVolumes.slice(0, period / 2).reduce((a, b) => a + b, 0) / (period / 2);
  const secondHalf = recentVolumes.slice(period / 2).reduce((a, b) => a + b, 0) / (period / 2);

  let trend = 'neutral';
  if (secondHalf > firstHalf * 1.1) trend = 'increasing';
  else if (secondHalf < firstHalf * 0.9) trend = 'decreasing';

  const spike = ratio > 2;

  return { avgVolume, ratio, trend, spike, current: currentVolume };
}

/**
 * Calculate Volatility (Standard Deviation)
 */
export function calculateVolatility(prices, period = 20) {
  if (prices.length < period) return 0;

  const returns = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }

  const recentReturns = returns.slice(-period);
  const mean = recentReturns.reduce((a, b) => a + b, 0) / period;
  const variance = recentReturns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / period;

  return Math.sqrt(variance) * 100; // Return as percentage
}

/**
 * Calculate Momentum
 */
export function calculateMomentum(prices, period = 10) {
  if (prices.length < period + 1) return [];

  const momentum = [];
  for (let i = period; i < prices.length; i++) {
    momentum.push(prices[i] - prices[i - period]);
  }

  return momentum;
}

/**
 * Detect Golden Cross / Death Cross
 */
export function detectCrossovers(prices) {
  const sma50 = calculateSMA(prices, 50);
  const sma200 = calculateSMA(prices, 200);

  if (sma50.length < 2 || sma200.length < 2) {
    return { type: 'none', signal: 'neutral' };
  }

  const current50 = sma50[sma50.length - 1];
  const current200 = sma200[sma200.length - 1];
  const prev50 = sma50[sma50.length - 2];
  const prev200 = sma200[sma200.length - 2];

  if (prev50 <= prev200 && current50 > current200) {
    return { type: 'golden_cross', signal: 'bullish' };
  } else if (prev50 >= prev200 && current50 < current200) {
    return { type: 'death_cross', signal: 'bearish' };
  }

  return { type: 'none', signal: current50 > current200 ? 'bullish' : 'bearish' };
}

/**
 * Comprehensive Technical Analysis
 */
export function analyzeTechnicals(prices, volumes) {
  const rsi = calculateRSI(prices);
  const macd = calculateMACD(prices);
  const bb = calculateBollingerBands(prices);
  const sr = calculateSupportResistance(prices);
  const volumeAnalysis = calculateVolumeAnalysis(volumes);
  const volatility = calculateVolatility(prices);
  const crossover = detectCrossovers(prices);

  // Calculate overall signal
  let bullishSignals = 0;
  let bearishSignals = 0;
  let totalSignals = 0;

  // RSI
  if (rsi.signal === 'oversold') bullishSignals++;
  else if (rsi.signal === 'overbought') bearishSignals++;
  totalSignals++;

  // MACD
  if (macd.crossover === 'bullish') bullishSignals++;
  else if (macd.crossover === 'bearish') bearishSignals++;
  totalSignals++;

  // Bollinger Bands
  if (bb.current?.position === 'below') bullishSignals++;
  else if (bb.current?.position === 'above') bearishSignals++;
  totalSignals++;

  // Crossover
  if (crossover.signal === 'bullish') bullishSignals++;
  else if (crossover.signal === 'bearish') bearishSignals++;
  totalSignals++;

  const bullishPercentage = (bullishSignals / totalSignals) * 100;
  const bearishPercentage = (bearishSignals / totalSignals) * 100;

  let overallSignal = 'neutral';
  if (bullishPercentage > 60) overallSignal = 'bullish';
  else if (bearishPercentage > 60) overallSignal = 'bearish';

  return {
    rsi,
    macd,
    bollingerBands: bb,
    supportResistance: sr,
    volume: volumeAnalysis,
    volatility,
    crossover,
    overallSignal,
    strength: Math.abs(bullishPercentage - bearishPercentage)
  };
}
