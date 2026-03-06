import { RefreshCw, Brain, Activity, Sun, Moon, Search, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';

export default function Header({
  coins,
  selectedCoin,
  onCoinChange,
  timeframes,
  selectedInterval,
  onIntervalChange,
  onRefresh,
  refreshing,
  autoRefresh,
  onAutoRefreshChange,
  lastUpdate,
  loadingCoins = false
}) {
  const { theme, toggleTheme } = useTheme();
  const timeSinceUpdate = lastUpdate ? Math.floor((Date.now() - lastUpdate) / 1000) : 0;

  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef(null);

  const filteredCoins = coins.filter(coin =>
    coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coin.displaySymbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateDropdownPosition = () => {
    if (dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 8,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  useEffect(() => {
    if (isDropdownOpen) {
      updateDropdownPosition();
      window.addEventListener('scroll', updateDropdownPosition);
      window.addEventListener('resize', updateDropdownPosition);
      return () => {
        window.removeEventListener('scroll', updateDropdownPosition);
        window.removeEventListener('resize', updateDropdownPosition);
      };
    }
  }, [isDropdownOpen]);

  console.log('🎨 Header rendering with theme:', theme);

  return (
    <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-6 border border-gray-200 dark:border-purple-500/20 shadow-lg dark:shadow-none transition-colors duration-300">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Logo and Title */}
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Brain className="w-10 h-10 text-purple-600 dark:text-purple-400" />
            <Activity className="w-5 h-5 text-green-600 dark:text-green-400 absolute -bottom-1 -right-1" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
              AI Crypto Predictor
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              Real-time predictions powered by machine learning
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="flex items-center space-x-2 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-700 dark:text-white px-4 py-2 rounded-lg transition-colors border border-gray-300 dark:border-purple-500/30"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
          {/* Coin Selector with Search */}
          <div ref={dropdownRef} className="relative w-full sm:w-64">
            <div
              onClick={() => {
                if (!loadingCoins) {
                  setIsDropdownOpen(!isDropdownOpen);
                  updateDropdownPosition();
                }
              }}
              className="bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white border border-gray-300 dark:border-purple-500/30 rounded-lg px-4 py-2 cursor-pointer hover:bg-gray-200 dark:hover:bg-white/20 transition-colors flex items-center justify-between"
            >
              <span className="truncate">
                {loadingCoins
                  ? 'Loading coins...'
                  : `${selectedCoin?.displaySymbol || selectedCoin?.symbol || 'N/A'} - ${selectedCoin?.name || 'Unknown'}`
                }
              </span>
              <Search className="w-4 h-4 ml-2 flex-shrink-0" />
            </div>

            {isDropdownOpen && !loadingCoins && createPortal(
              <div
                className="fixed bg-white dark:bg-slate-800 border border-gray-300 dark:border-purple-500/30 rounded-lg shadow-2xl overflow-hidden"
                style={{
                  top: `${dropdownPosition.top}px`,
                  left: `${dropdownPosition.left}px`,
                  width: `${dropdownPosition.width}px`,
                  zIndex: 99999
                }}>
                {/* Search Input */}
                <div className="p-2 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-slate-800 z-10">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search coins..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-white pl-10 pr-8 py-2 rounded border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                    {searchTerm && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchTerm('');
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Coin List */}
                <div className="overflow-y-auto max-h-80">
                  {filteredCoins.length === 0 ? (
                    <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                      No coins found
                    </div>
                  ) : (
                    filteredCoins.map(coin => {
                      const isSelected = coin.id === selectedCoin?.id || coin.symbol === selectedCoin?.symbol;
                      return (
                        <div
                          key={`${coin.id}-${coin.symbol}`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('🪙 CLICK DETECTED - Selecting coin:', coin);
                            console.log('🪙 Current selectedCoin:', selectedCoin);
                            console.log('🪙 Is same coin?', isSelected);

                            if (typeof onCoinChange === 'function') {
                              onCoinChange(coin);
                              console.log('✅ onCoinChange called');
                            } else {
                              console.error('❌ onCoinChange is not a function!', typeof onCoinChange);
                            }

                            setIsDropdownOpen(false);
                            setSearchTerm('');
                          }}
                          className={`px-4 py-2 cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors active:bg-purple-300 dark:active:bg-purple-800 ${
                            isSelected ? 'bg-purple-200 dark:bg-purple-900/50 font-bold' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-900 dark:text-white">
                              {coin.displaySymbol}
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              {coin.name}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Results Count */}
                <div className="p-2 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 text-center sticky bottom-0 bg-white dark:bg-slate-800">
                  {filteredCoins.length} of {coins.length} coins
                </div>
              </div>,
              document.body
            )}
          </div>

          {/* Timeframe Selector */}
          <select
            value={selectedInterval}
            onChange={(e) => onIntervalChange(e.target.value)}
            className="bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white border border-gray-300 dark:border-purple-500/30 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-auto transition-colors"
          >
            {timeframes.map(tf => (
              <option key={tf.value} value={tf.value} className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">
                {tf.label}
              </option>
            ))}
          </select>

          {/* Auto-refresh Toggle */}
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onAutoRefreshChange(e.target.checked)}
              className="w-4 h-4 text-purple-600 bg-white border-gray-300 rounded focus:ring-purple-500"
            />
            <span className="text-gray-700 dark:text-white text-sm">Auto-refresh</span>
          </label>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* Last Update */}
          <div className="text-gray-600 dark:text-gray-300 text-sm">
            Updated {timeSinceUpdate}s ago
          </div>
        </div>
      </div>
    </div>
  );
}
