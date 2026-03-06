/**
 * Binance API Service
 * No rate limits for public endpoints, more reliable than CoinGecko
 */

const BASE_URL = 'https://api.binance.com/api/v3';

class CacheManager {
  constructor() {
    this.cache = new Map();
  }

  set(key, value, ttl) {
    const expiresAt = Date.now() + ttl;
    this.cache.set(key, { value, expiresAt });
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  clear() {
    this.cache.clear();
  }
}

class BinanceAPI {
  constructor() {
    this.cache = new CacheManager();
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }

  async fetchWithRetry(url, options = {}, attempt = 1) {
    try {
      console.log(`Fetching from Binance (attempt ${attempt}):`, url);

      const response = await fetch(url, {
        ...options,
        headers: {
          'Accept': 'application/json',
          ...options.headers
        }
      });

      if (!response.ok) {
        throw new Error(`Binance API Error (${response.status}): ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`Successfully fetched data from Binance`);
      return data;
    } catch (error) {
      console.error(`Fetch error (attempt ${attempt}):`, error.message);

      if (attempt < this.retryAttempts) {
        const waitTime = this.retryDelay * attempt;
        console.log(`Retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        return this.fetchWithRetry(url, options, attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Get current price and 24h stats
   */
  async getCurrentPrice(symbol) {
    const cacheKey = `price_${symbol}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/ticker/24hr?symbol=${symbol}`;
    const data = await this.fetchWithRetry(url);

    const result = {
      price: parseFloat(data.lastPrice),
      change24h: parseFloat(data.priceChangePercent),
      volume24h: parseFloat(data.volume) * parseFloat(data.lastPrice),
      high24h: parseFloat(data.highPrice),
      low24h: parseFloat(data.lowPrice),
      timestamp: Date.now()
    };

    this.cache.set(cacheKey, result, 5000); // 5 second cache
    return result;
  }

  /**
   * Get historical kline/candlestick data
   * Interval: configurable (1m, 5m, 15m, 30m, 1h, 4h, 1d)
   * Limit: calculated based on days and interval
   */
  async getHistoricalData(symbol, days = 7, interval = '1h') {
    const cacheKey = `historical_${symbol}_${days}_${interval}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    // Calculate limit based on interval
    const intervalsPerDay = {
      '1m': 1440,
      '5m': 288,
      '15m': 96,
      '30m': 48,
      '1h': 24,
      '4h': 6,
      '1d': 1
    };
    const limit = Math.min(days * (intervalsPerDay[interval] || 24), 1000); // Binance max 1000
    const url = `${BASE_URL}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    const data = await this.fetchWithRetry(url);

    // Binance kline format: [timestamp, open, high, low, close, volume, ...]
    const ohlcData = data.map(candle => ({
      timestamp: candle[0],
      open: parseFloat(candle[1]),
      high: parseFloat(candle[2]),
      low: parseFloat(candle[3]),
      close: parseFloat(candle[4]),
      volume: parseFloat(candle[5])
    }));

    console.log('📊 OHLC Data Sample:', {
      totalCandles: ohlcData.length,
      firstCandle: ohlcData[0],
      lastCandle: ohlcData[ohlcData.length - 1]
    });

    const result = {
      prices: ohlcData.map(p => ({ timestamp: p.timestamp, price: p.close })),
      volumes: ohlcData.map(p => ({ timestamp: p.timestamp, volume: p.volume })),
      ohlc: ohlcData,
      symbol,
      days,
      interval
    };

    this.cache.set(cacheKey, result, 60000); // 1 minute cache
    return result;
  }

  /**
   * Get exchange info for symbol details
   */
  async getSymbolInfo(symbol) {
    const cacheKey = `info_${symbol}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/exchangeInfo?symbol=${symbol}`;
    const data = await this.fetchWithRetry(url);

    if (!data.symbols || data.symbols.length === 0) {
      throw new Error(`Symbol ${symbol} not found`);
    }

    const symbolInfo = data.symbols[0];
    const result = {
      symbol: symbolInfo.symbol,
      baseAsset: symbolInfo.baseAsset,
      quoteAsset: symbolInfo.quoteAsset,
      status: symbolInfo.status
    };

    this.cache.set(cacheKey, result, 300000); // 5 minute cache
    return result;
  }

  /**
   * Get all USDT trading pairs from Binance
   */
  async getAllUSDTPairs() {
    const cacheKey = 'all_usdt_pairs';
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/exchangeInfo`;
    const data = await this.fetchWithRetry(url);

    // Filter for USDT pairs that are actively trading
    const usdtPairs = data.symbols
      .filter(symbol =>
        symbol.quoteAsset === 'USDT' &&
        symbol.status === 'TRADING' &&
        !symbol.symbol.includes('UP') &&
        !symbol.symbol.includes('DOWN') &&
        !symbol.symbol.includes('BULL') &&
        !symbol.symbol.includes('BEAR')
      )
      .map(symbol => ({
        id: symbol.baseAsset.toLowerCase(),
        symbol: symbol.symbol,
        name: symbol.baseAsset,
        displaySymbol: symbol.baseAsset,
        category: 'market'
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    console.log(`✅ Loaded ${usdtPairs.length} USDT trading pairs from Binance`);

    this.cache.set(cacheKey, usdtPairs, 3600000); // 1 hour cache
    return usdtPairs;
  }

  clearCache() {
    this.cache.clear();
  }
}

// Singleton instance
const binanceAPI = new BinanceAPI();

export default binanceAPI;

// Supported cryptocurrencies with Binance symbols
export const SUPPORTED_COINS = [
  // Major Cryptocurrencies
  { id: 'bitcoin', symbol: 'BTCUSDT', name: 'Bitcoin', displaySymbol: 'BTC', category: 'major' },
  { id: 'ethereum', symbol: 'ETHUSDT', name: 'Ethereum', displaySymbol: 'ETH', category: 'major' },
  { id: 'binancecoin', symbol: 'BNBUSDT', name: 'BNB', displaySymbol: 'BNB', category: 'major' },
  { id: 'ripple', symbol: 'XRPUSDT', name: 'XRP', displaySymbol: 'XRP', category: 'major' },
  { id: 'cardano', symbol: 'ADAUSDT', name: 'Cardano', displaySymbol: 'ADA', category: 'major' },
  { id: 'solana', symbol: 'SOLUSDT', name: 'Solana', displaySymbol: 'SOL', category: 'major' },
  { id: 'polkadot', symbol: 'DOTUSDT', name: 'Polkadot', displaySymbol: 'DOT', category: 'major' },
  { id: 'dogecoin', symbol: 'DOGEUSDT', name: 'Dogecoin', displaySymbol: 'DOGE', category: 'major' },
  { id: 'avalanche', symbol: 'AVAXUSDT', name: 'Avalanche', displaySymbol: 'AVAX', category: 'major' },
  { id: 'polygon', symbol: 'MATICUSDT', name: 'Polygon', displaySymbol: 'MATIC', category: 'major' },
  { id: 'chainlink', symbol: 'LINKUSDT', name: 'Chainlink', displaySymbol: 'LINK', category: 'major' },
  { id: 'litecoin', symbol: 'LTCUSDT', name: 'Litecoin', displaySymbol: 'LTC', category: 'major' },
  { id: 'stellar', symbol: 'XLMUSDT', name: 'Stellar', displaySymbol: 'XLM', category: 'major' },
  { id: 'cosmos', symbol: 'ATOMUSDT', name: 'Cosmos', displaySymbol: 'ATOM', category: 'major' },
  { id: 'near', symbol: 'NEARUSDT', name: 'NEAR Protocol', displaySymbol: 'NEAR', category: 'major' },
  { id: 'algorand', symbol: 'ALGOUSDT', name: 'Algorand', displaySymbol: 'ALGO', category: 'major' },
  { id: 'vechain', symbol: 'VETUSDT', name: 'VeChain', displaySymbol: 'VET', category: 'major' },
  { id: 'filecoin', symbol: 'FILUSDT', name: 'Filecoin', displaySymbol: 'FIL', category: 'major' },
  { id: 'aptos', symbol: 'APTUSDT', name: 'Aptos', displaySymbol: 'APT', category: 'major' },
  { id: 'hedera', symbol: 'HBARUSDT', name: 'Hedera', displaySymbol: 'HBAR', category: 'major' },

  // DeFi Tokens
  { id: 'uniswap', symbol: 'UNIUSDT', name: 'Uniswap', displaySymbol: 'UNI', category: 'defi' },
  { id: 'aave', symbol: 'AAVEUSDT', name: 'Aave', displaySymbol: 'AAVE', category: 'defi' },
  { id: 'maker', symbol: 'MKRUSDT', name: 'Maker', displaySymbol: 'MKR', category: 'defi' },
  { id: 'compound', symbol: 'COMPUSDT', name: 'Compound', displaySymbol: 'COMP', category: 'defi' },
  { id: 'curve', symbol: 'CRVUSDT', name: 'Curve DAO', displaySymbol: 'CRV', category: 'defi' },
  { id: 'pancakeswap', symbol: 'CAKEUSDT', name: 'PancakeSwap', displaySymbol: 'CAKE', category: 'defi' },
  { id: 'sushi', symbol: 'SUSHIUSDT', name: 'SushiSwap', displaySymbol: 'SUSHI', category: 'defi' },
  { id: '1inch', symbol: '1INCHUSDT', name: '1inch', displaySymbol: '1INCH', category: 'defi' },
  { id: 'synthetix', symbol: 'SNXUSDT', name: 'Synthetix', displaySymbol: 'SNX', category: 'defi' },
  { id: 'yearn-finance', symbol: 'YFIUSDT', name: 'Yearn Finance', displaySymbol: 'YFI', category: 'defi' },
  { id: 'balancer', symbol: 'BALUSDT', name: 'Balancer', displaySymbol: 'BAL', category: 'defi' },
  { id: 'convex-finance', symbol: 'CVXUSDT', name: 'Convex Finance', displaySymbol: 'CVX', category: 'defi' },
  { id: 'frax-share', symbol: 'FXSUSDT', name: 'Frax Share', displaySymbol: 'FXS', category: 'defi' },
  { id: 'gmx', symbol: 'GMXUSDT', name: 'GMX', displaySymbol: 'GMX', category: 'defi' },
  { id: 'lido-dao', symbol: 'LDOUSDT', name: 'Lido DAO', displaySymbol: 'LDO', category: 'defi' },

  // Meme Coins
  { id: 'shiba-inu', symbol: 'SHIBUSDT', name: 'Shiba Inu', displaySymbol: 'SHIB', category: 'meme' },
  { id: 'pepe', symbol: 'PEPEUSDT', name: 'Pepe', displaySymbol: 'PEPE', category: 'meme' },
  { id: 'floki', symbol: 'FLOKIUSDT', name: 'Floki Inu', displaySymbol: 'FLOKI', category: 'meme' },
  { id: 'bonk', symbol: 'BONKUSDT', name: 'Bonk', displaySymbol: 'BONK', category: 'meme' },
  { id: 'babydoge', symbol: '1000SATSUSDT', name: 'Baby Doge', displaySymbol: '1000SATS', category: 'meme' },
  { id: 'meme', symbol: 'MEMEUSDT', name: 'Meme', displaySymbol: 'MEME', category: 'meme' },

  // Layer 2 & Scaling
  { id: 'arbitrum', symbol: 'ARBUSDT', name: 'Arbitrum', displaySymbol: 'ARB', category: 'layer2' },
  { id: 'optimism', symbol: 'OPUSDT', name: 'Optimism', displaySymbol: 'OP', category: 'layer2' },
  { id: 'immutablex', symbol: 'IMXUSDT', name: 'Immutable X', displaySymbol: 'IMX', category: 'layer2' },

  // AI & Gaming
  { id: 'render', symbol: 'RENDERUSDT', name: 'Render', displaySymbol: 'RENDER', category: 'ai' },
  { id: 'fetch-ai', symbol: 'FETUSDT', name: 'Fetch.ai', displaySymbol: 'FET', category: 'ai' },
  { id: 'singularitynet', symbol: 'AGIXUSDT', name: 'SingularityNET', displaySymbol: 'AGIX', category: 'ai' },
  { id: 'axie-infinity', symbol: 'AXSUSDT', name: 'Axie Infinity', displaySymbol: 'AXS', category: 'gaming' },
  { id: 'the-sandbox', symbol: 'SANDUSDT', name: 'The Sandbox', displaySymbol: 'SAND', category: 'gaming' },
  { id: 'decentraland', symbol: 'MANAUSDT', name: 'Decentraland', displaySymbol: 'MANA', category: 'gaming' },
  { id: 'gala', symbol: 'GALAUSDT', name: 'Gala', displaySymbol: 'GALA', category: 'gaming' },

  // Stablecoins
  { id: 'tether', symbol: 'USDTUSDT', name: 'Tether', displaySymbol: 'USDT', category: 'stablecoin' },
  { id: 'usd-coin', symbol: 'USDCUSDT', name: 'USD Coin', displaySymbol: 'USDC', category: 'stablecoin' },
  { id: 'dai', symbol: 'DAIUSDT', name: 'Dai', displaySymbol: 'DAI', category: 'stablecoin' },

  // Privacy Coins
  { id: 'monero', symbol: 'XMRUSDT', name: 'Monero', displaySymbol: 'XMR', category: 'privacy' },

  // Other Notable
  { id: 'tron', symbol: 'TRXUSDT', name: 'TRON', displaySymbol: 'TRX', category: 'other' },
  { id: 'ethereum-classic', symbol: 'ETCUSDT', name: 'Ethereum Classic', displaySymbol: 'ETC', category: 'other' },
  { id: 'eos', symbol: 'EOSUSDT', name: 'EOS', displaySymbol: 'EOS', category: 'other' },
  { id: 'tezos', symbol: 'XTZUSDT', name: 'Tezos', displaySymbol: 'XTZ', category: 'other' },
  { id: 'iota', symbol: 'IOTAUSDT', name: 'IOTA', displaySymbol: 'IOTA', category: 'other' },
  { id: 'neo', symbol: 'NEOUSDT', name: 'NEO', displaySymbol: 'NEO', category: 'other' },
  { id: 'bitcoin-cash', symbol: 'BCHUSDT', name: 'Bitcoin Cash', displaySymbol: 'BCH', category: 'other' },
  { id: 'zcash', symbol: 'ZECUSDT', name: 'Zcash', displaySymbol: 'ZEC', category: 'other' }
];

// Supported timeframes
export const TIMEFRAME_OPTIONS = [
  { value: '1m', label: '1 Minute' },
  { value: '5m', label: '5 Minutes' },
  { value: '15m', label: '15 Minutes' },
  { value: '30m', label: '30 Minutes' },
  { value: '1h', label: '1 Hour' },
  { value: '4h', label: '4 Hours' },
  { value: '1d', label: '1 Day' }
];
