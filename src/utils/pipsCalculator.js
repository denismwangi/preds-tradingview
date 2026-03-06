/**
 * Pips Calculator Utility
 * Calculate price changes in pips for forex/crypto trading
 */

/**
 * Calculate pip value based on asset type
 * For crypto: 1 pip = 0.01 (1 cent for USD pairs)
 * For forex major pairs: 1 pip = 0.0001
 */
export function calculatePips(oldPrice, newPrice, symbol = 'BTCUSDT') {
  const priceDiff = newPrice - oldPrice;

  // For crypto pairs against USD, use 2 decimal places (cents)
  // 1 pip = $0.01 for most crypto
  let pipValue = 0.01;

  // For lower priced coins, adjust pip value
  if (oldPrice < 1) {
    pipValue = 0.0001; // 4 decimal places for low price coins
  } else if (oldPrice < 10) {
    pipValue = 0.001; // 3 decimal places
  }

  const pips = priceDiff / pipValue;

  return {
    pips: Math.round(pips * 100) / 100, // Round to 2 decimals
    priceDiff,
    direction: pips > 0 ? 'up' : pips < 0 ? 'down' : 'neutral',
    pipValue
  };
}

/**
 * Calculate pips between consecutive price points
 */
export function calculatePipsTimeSeries(prices) {
  if (prices.length < 2) return [];

  const pipsData = [];

  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];

    const pipsInfo = calculatePips(prev.price, curr.price);

    pipsData.push({
      timestamp: curr.timestamp,
      price: curr.price,
      pips: pipsInfo.pips,
      direction: pipsInfo.direction,
      priceDiff: pipsInfo.priceDiff,
      cumulativePips: i === 1 ? pipsInfo.pips : pipsData[i - 2].cumulativePips + pipsInfo.pips
    });
  }

  return pipsData;
}

/**
 * Calculate average pips movement per time period
 */
export function calculateAveragePipsMovement(pipsData, periods = 24) {
  if (pipsData.length < periods) {
    periods = pipsData.length;
  }

  const recentData = pipsData.slice(-periods);
  const totalPips = recentData.reduce((sum, item) => sum + Math.abs(item.pips), 0);
  const avgPips = totalPips / periods;

  const upMoves = recentData.filter(item => item.direction === 'up').length;
  const downMoves = recentData.filter(item => item.direction === 'down').length;

  return {
    averagePips: Math.round(avgPips * 100) / 100,
    totalPeriods: periods,
    upMoves,
    downMoves,
    trend: upMoves > downMoves ? 'bullish' : downMoves > upMoves ? 'bearish' : 'neutral'
  };
}

/**
 * Format pips for display
 */
export function formatPips(pips, showSign = true) {
  const sign = showSign && pips > 0 ? '+' : '';
  return `${sign}${pips.toFixed(2)} pips`;
}

/**
 * Get pip color based on direction
 */
export function getPipColor(pips) {
  if (pips > 0) return 'text-green-400';
  if (pips < 0) return 'text-red-400';
  return 'text-gray-400';
}

/**
 * Get pip direction arrow
 */
export function getPipArrow(pips) {
  if (pips > 5) return '⬆️';
  if (pips > 0) return '↗️';
  if (pips < -5) return '⬇️';
  if (pips < 0) return '↘️';
  return '→';
}

/**
 * Calculate real-time pips from last known price
 */
export function calculateRealTimePips(lastPrice, currentPrice, basePrice) {
  const pipsSinceBase = calculatePips(basePrice, currentPrice);
  const pipsSinceLast = calculatePips(lastPrice, currentPrice);

  return {
    sinceBase: pipsSinceBase,
    sinceLast: pipsSinceLast,
    currentPrice,
    lastPrice,
    basePrice
  };
}
