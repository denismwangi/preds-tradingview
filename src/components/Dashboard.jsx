import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Activity, AlertCircle } from 'lucide-react';
import binanceAPI, { SUPPORTED_COINS, TIMEFRAME_OPTIONS } from '../services/binanceApi';
import EnsemblePredictor from '../services/ensemblePredictor';
import Header from './Header';
import PriceDisplay from './PriceDisplay';
import MainChart from './MainChart';
import TechnicalIndicators from './TechnicalIndicators';
import PredictionPanel from './PredictionPanel';
import BacktestingPanel from './BacktestingPanel';

export default function Dashboard() {
  const [availableCoins, setAvailableCoins] = useState(SUPPORTED_COINS);
  const [selectedCoin, setSelectedCoin] = useState(SUPPORTED_COINS[0]);
  const [selectedInterval, setSelectedInterval] = useState('1h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingCoins, setLoadingCoins] = useState(true);

  // Data states
  const [currentPrice, setCurrentPrice] = useState(null);
  const [historicalData, setHistoricalData] = useState(null);
  const [coinDetails, setCoinDetails] = useState(null);

  // Prediction states
  const [predictions, setPredictions] = useState(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('30min');
  const [predictor, setPredictor] = useState(null);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);

  // Auto-refresh
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Load all available coins from Binance
  useEffect(() => {
    const loadCoins = async () => {
      try {
        setLoadingCoins(true);
        const allCoins = await binanceAPI.getAllUSDTPairs();
        setAvailableCoins(allCoins);
        setSelectedCoin(allCoins[0]);
        console.log(`✅ Loaded ${allCoins.length} coins from Binance`);
      } catch (err) {
        console.error('Failed to load coins, using defaults:', err);
        setAvailableCoins(SUPPORTED_COINS);
      } finally {
        setLoadingCoins(false);
      }
    };
    loadCoins();
  }, []);

  // Initialize predictor
  useEffect(() => {
    const newPredictor = new EnsemblePredictor();
    setPredictor(newPredictor);

    return () => {
      if (newPredictor) {
        newPredictor.dispose();
      }
    };
  }, []);

  // Fetch data
  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);

    console.log('📊 Fetching data for coin:', {
      id: selectedCoin?.id,
      symbol: selectedCoin?.symbol,
      displaySymbol: selectedCoin?.displaySymbol,
      name: selectedCoin?.name
    });

    if (!selectedCoin || !selectedCoin.symbol) {
      console.error('❌ Cannot fetch data - invalid selectedCoin:', selectedCoin);
      setError('Invalid coin selected');
      setLoading(false);
      return;
    }

    try {
      // Fetch price and historical data from Binance
      const [priceData, historical] = await Promise.all([
        binanceAPI.getCurrentPrice(selectedCoin.symbol),
        binanceAPI.getHistoricalData(selectedCoin.symbol, 7, selectedInterval)
      ]);

      console.log('✅ Data fetched successfully for:', selectedCoin.symbol);

      // Create coin details object
      const details = {
        id: selectedCoin.id,
        symbol: selectedCoin.displaySymbol || selectedCoin.symbol,
        name: selectedCoin.name
      };

      setCurrentPrice(priceData);
      setHistoricalData(historical);
      setCoinDetails(details);
      setLastUpdate(Date.now());
      setLoading(false);
      setRefreshing(false);

      console.log('Data loaded successfully:', {
        prices: historical.prices.length,
        volumes: historical.volumes.length,
        ohlc: historical.ohlc ? historical.ohlc.length : 'MISSING',
        ohlcSample: historical.ohlc ? historical.ohlc[0] : 'NO DATA'
      });

      // Train and predict AFTER data is displayed (non-blocking)
      if (predictor && historical.prices.length > 60) {
        setTimeout(() => {
          trainAndPredict(historical);
        }, 100);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.message);
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCoin, selectedInterval, predictor]);

  // Train model and generate predictions
  const trainAndPredict = async (data) => {
    if (!predictor || isTraining) return;

    try {
      setIsTraining(true);
      setTrainingProgress(0);

      const prices = data.prices.map(p => p.price);
      const volumes = data.volumes.map(v => v.volume);

      // Train with progress updates
      await predictor.train(prices, volumes, {
        epochs: 30,
        batchSize: 32,
        onEpochEnd: (epoch, logs) => {
          setTrainingProgress(((epoch + 1) / 30) * 100);
        }
      });

      // Generate predictions
      const allPredictions = await predictor.predictAllTimeframes(prices, volumes);
      setPredictions(allPredictions);
    } catch (err) {
      console.error('Training/Prediction error:', err);
      setError('Failed to generate predictions: ' + err.message);
    } finally {
      setIsTraining(false);
      setTrainingProgress(0);
    }
  };

  // Initial load
  useEffect(() => {
    fetchData();
  }, [selectedCoin, selectedInterval]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchData(false);
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, fetchData, selectedCoin, selectedInterval]);

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchData(false);
  };

  // Handle coin change
  const handleCoinChange = (coin) => {
    console.log('🔄 Dashboard - Coin change requested:', coin);
    console.log('🔄 Dashboard - Previous coin:', selectedCoin);

    // Ensure coin has required properties
    if (!coin || !coin.symbol) {
      console.error('❌ Invalid coin object:', coin);
      return;
    }

    setSelectedCoin(coin);
    setPredictions(null);
    setLoading(true);

    console.log('✅ Dashboard - Coin changed successfully to:', coin.displaySymbol || coin.symbol);
  };

  // Handle interval change
  const handleIntervalChange = (interval) => {
    setSelectedInterval(interval);
    setPredictions(null);
    setLoading(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-16 h-16 text-purple-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-900 dark:text-white text-xl">Loading market data...</p>
        </div>
      </div>
    );
  }

  if (error && !historicalData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-8 max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white text-center mb-2">Error Loading Data</h2>
          <p className="text-gray-300 text-center mb-4">{error}</p>
          <button
            onClick={() => fetchData()}
            className="w-full bg-purple-500 hover:bg-purple-600 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-6">
      <div className="max-w-[1920px] mx-auto space-y-6">
        {/* Header */}
        <Header
          coins={availableCoins}
          selectedCoin={selectedCoin}
          onCoinChange={handleCoinChange}
          timeframes={TIMEFRAME_OPTIONS}
          selectedInterval={selectedInterval}
          onIntervalChange={handleIntervalChange}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          autoRefresh={autoRefresh}
          onAutoRefreshChange={setAutoRefresh}
          lastUpdate={lastUpdate}
          loadingCoins={loadingCoins}
        />

        {/* Price Display */}
        <PriceDisplay
          coin={selectedCoin}
          currentPrice={currentPrice}
          details={coinDetails}
        />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Sidebar - Technical Indicators */}
          <div className="xl:col-span-3 space-y-6">
            <TechnicalIndicators
              historicalData={historicalData}
              side="left"
            />
          </div>

          {/* Center - Main Chart */}
          <div className="xl:col-span-6">
            <MainChart
              historicalData={historicalData}
              coin={selectedCoin}
              predictions={predictions}
              selectedTimeframe={selectedTimeframe}
            />
          </div>

          {/* Right Sidebar - Technical Indicators */}
          <div className="xl:col-span-3 space-y-6">
            <TechnicalIndicators
              historicalData={historicalData}
              side="right"
            />
          </div>
        </div>

        {/* Training Progress */}
        {false && isTraining && (
          <div className="bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-lg p-6 border border-gray-200 dark:border-purple-500/30 shadow-lg dark:shadow-none transition-colors">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-900 dark:text-white font-semibold">Training AI Model...</span>
              <span className="text-gray-600 dark:text-gray-300">{Math.round(trainingProgress)}%</span>
            </div>
            <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${trainingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Prediction Panel */}
        {false && (
          <PredictionPanel
            predictions={predictions}
            selectedTimeframe={selectedTimeframe}
            onTimeframeChange={setSelectedTimeframe}
            currentPrice={currentPrice?.price}
            isLoading={isTraining}
          />
        )}

        {/* Backtesting Panel */}
        <BacktestingPanel
          historicalData={historicalData}
          predictor={predictor}
          coin={selectedCoin}
        />
      </div>
    </div>
  );
}
