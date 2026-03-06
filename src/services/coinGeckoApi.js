/**
 * CoinGecko API Service
 * Handles all API interactions with rate limiting and caching
 */

const BASE_URL = 'https://api.coingecko.com/api/v3';
const RATE_LIMIT = 50; // calls per minute
const CACHE_TTL = 30000; // 30 seconds for current prices
const HISTORICAL_CACHE_TTL = 300000; // 5 minutes for historical data

class RateLimiter {
  constructor(maxRequests, interval) {
    this.maxRequests = maxRequests;
    this.interval = interval;
    this.requests = [];
  }

  async throttle() {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.interval);

    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0];
      const waitTime = this.interval - (now - oldestRequest);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return this.throttle();
    }

    this.requests.push(now);
  }
}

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

class CoinGeckoAPI {
  constructor() {
    this.rateLimiter = new RateLimiter(RATE_LIMIT, 60000); // 50 calls per minute
    this.cache = new CacheManager();
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }

  async fetchWithRetry(url, options = {}, attempt = 1) {
    try {
      await this.rateLimiter.throttle();

      console.log(`Fetching from CoinGecko (attempt ${attempt}):`, url);

      const response = await fetch(url, {
        ...options,
        headers: {
          'Accept': 'application/json',
          ...options.headers
        }
      });

      if (!response.ok) {
        if (response.status === 429) {
          // Rate limit hit
          const retryAfter = response.headers.get('Retry-After') || 60;
          console.warn(`Rate limit hit. Waiting ${retryAfter} seconds before retry...`);

          if (attempt < this.retryAttempts) {
            await new Promise(resolve => setTimeout(resolve, parseInt(retryAfter) * 1000));
            return this.fetchWithRetry(url, options, attempt + 1);
          }
          throw new Error(`Rate limit exceeded. Please wait a moment and try again.`);
        }
        throw new Error(`API Error (${response.status}): ${response.statusText}. Try again in a moment.`);
      }

      const data = await response.json();
      console.log(`Successfully fetched data from CoinGecko`);
      return data;
    } catch (error) {
      console.error(`Fetch error (attempt ${attempt}):`, error.message);

      if (attempt < this.retryAttempts && !error.message.includes('Rate limit')) {
        const waitTime = this.retryDelay * attempt;
        console.log(`Retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        return this.fetchWithRetry(url, options, attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Get current price and market data for a cryptocurrency
   */
  async getCurrentPrice(coinId) {
    const cacheKey = `price_${coinId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/simple/price?ids=${coinId}&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`;
    const data = await this.fetchWithRetry(url);

    const result = {
      price: data[coinId].usd,
      marketCap: data[coinId].usd_market_cap,
      volume24h: data[coinId].usd_24h_vol,
      change24h: data[coinId].usd_24h_change,
      timestamp: Date.now()
    };

    this.cache.set(cacheKey, result, CACHE_TTL);
    return result;
  }

  /**
   * Get historical market data (price, volume, market cap)
   */
  async getHistoricalData(coinId, days = 7) {
    const cacheKey = `historical_${coinId}_${days}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=hourly`;
    const data = await this.fetchWithRetry(url);

    const result = {
      prices: data.prices.map(([timestamp, price]) => ({ timestamp, price })),
      volumes: data.total_volumes.map(([timestamp, volume]) => ({ timestamp, volume })),
      marketCaps: data.market_caps.map(([timestamp, marketCap]) => ({ timestamp, marketCap })),
      coinId,
      days
    };

    this.cache.set(cacheKey, result, HISTORICAL_CACHE_TTL);
    return result;
  }

  /**
   * Get detailed coin information
   */
  async getCoinDetails(coinId) {
    const cacheKey = `details_${coinId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/coins/${coinId}?localization=false&tickers=false&community_data=false&developer_data=false`;
    const data = await this.fetchWithRetry(url);

    const result = {
      id: data.id,
      symbol: data.symbol.toUpperCase(),
      name: data.name,
      image: data.image?.large,
      description: data.description?.en,
      marketCapRank: data.market_cap_rank
    };

    this.cache.set(cacheKey, result, HISTORICAL_CACHE_TTL);
    return result;
  }

  /**
   * Get OHLC data (Open, High, Low, Close)
   */
  async getOHLC(coinId, days = 7) {
    const cacheKey = `ohlc_${coinId}_${days}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const url = `${BASE_URL}/coins/${coinId}/ohlc?vs_currency=usd&days=${days}`;
    const data = await this.fetchWithRetry(url);

    const result = data.map(([timestamp, open, high, low, close]) => ({
      timestamp,
      open,
      high,
      low,
      close
    }));

    this.cache.set(cacheKey, result, HISTORICAL_CACHE_TTL);
    return result;
  }

  clearCache() {
    this.cache.clear();
  }
}

// Singleton instance
const coinGeckoAPI = new CoinGeckoAPI();

export default coinGeckoAPI;

// Supported cryptocurrencies
export const SUPPORTED_COINS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP' }
];
