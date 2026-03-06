import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react';

export default function PriceDisplay({ coin, currentPrice, details }) {
  if (!currentPrice) {
    return (
      <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/20 animate-pulse transition-colors">
        <div className="h-24 bg-gray-100 dark:bg-white/10 rounded"></div>
      </div>
    );
  }

  const isPositive = currentPrice.change24h >= 0;
  const formatNumber = (num) => {
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  return (
    <div className="bg-gradient-to-br from-white/90 to-white/80 dark:from-white/10 dark:to-white/5 backdrop-blur-md rounded-lg p-8 border border-gray-200 dark:border-purple-500/30 shadow-lg dark:shadow-none transition-colors duration-300">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        {/* Main Price Section */}
        <div className="flex items-center space-x-6">
          {details?.image && (
            <img
              src={details.image}
              alt={coin.name}
              className="w-16 h-16 rounded-full"
            />
          )}
          <div>
            <div className="flex items-baseline space-x-3">
              <h2 className="text-gray-600 dark:text-gray-400 text-lg">{coin.name}</h2>
              <span className="text-gray-500 dark:text-gray-500 text-sm">{coin.displaySymbol}</span>
            </div>
            <div className="flex items-baseline space-x-4 mt-2">
              <span className="text-5xl font-bold text-gray-900 dark:text-white font-mono">
                ${currentPrice.price.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </span>
              <div className={`flex items-center space-x-1 ${isPositive ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                {isPositive ? (
                  <TrendingUp className="w-6 h-6" />
                ) : (
                  <TrendingDown className="w-6 h-6" />
                )}
                <span className="text-2xl font-bold">
                  {isPositive ? '+' : ''}{currentPrice.change24h.toFixed(2)}%
                </span>
              </div>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">24h Change</p>
          </div>
        </div>

        {/* Market Stats */}
        <div className="grid grid-cols-2 gap-6">
          <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4 border border-gray-200 dark:border-white/10 transition-colors">
            <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 mb-1">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">24h High</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white font-mono">
              ${currentPrice.high24h?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4 border border-gray-200 dark:border-white/10 transition-colors">
            <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 mb-1">
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm">24h Volume</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white font-mono">
              {formatNumber(currentPrice.volume24h)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
