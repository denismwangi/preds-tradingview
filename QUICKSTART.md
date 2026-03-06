# 🚀 Quick Start Guide

## Installation & Setup (2 minutes)

### Step 1: Install Dependencies
```bash
npm install
```

This will install:
- React 18.2.0
- TensorFlow.js 4.15.0
- Recharts 2.10.3
- Lucide React (icons)
- Vite (build tool)
- Tailwind CSS

### Step 2: Start Development Server
```bash
npm run dev
```

The app will automatically open at `http://localhost:3000`

### Step 3: Wait for Initial Load
The application will:
1. Fetch Bitcoin data from CoinGecko (2-3 seconds)
2. Calculate technical indicators (instant)
3. Train AI model (20-30 seconds)
4. Generate predictions for all timeframes (5 seconds)

## What You'll See

### 1. **Header Section**
- Cryptocurrency selector (BTC, ETH, BNB, SOL, ADA, XRP)
- Auto-refresh toggle
- Manual refresh button
- Last update timestamp

### 2. **Price Display** (Top)
- Large current price with 24h change
- Market cap and volume stats
- Color-coded gains/losses

### 3. **Technical Indicators** (Left Sidebar)
- RSI gauge (0-100 scale)
- Volume analysis
- Overall trend indicator

### 4. **Main Chart** (Center)
- 7-day price history
- Bollinger Bands overlay
- Volume bars at bottom
- Predicted price (dotted line)

### 5. **Technical Indicators** (Right Sidebar)
- MACD with crossover signals
- Bollinger Bands values
- Support & Resistance levels

### 6. **AI Prediction Panel** (Below Chart)
- Current vs Predicted price
- Confidence score (0-100%)
- BUY/SELL/HOLD signal
- Price range forecast
- Supporting factors
- Model breakdown

### 7. **Backtesting Panel** (Bottom)
- Run backtest button
- Accuracy metrics (MAE, RMSE, Direction Accuracy)
- Performance analysis

## Testing the Features

### Test 1: Switch Cryptocurrencies
1. Click cryptocurrency dropdown in header
2. Select Ethereum (ETH)
3. Wait for new data to load and model to retrain

### Test 2: View Different Timeframes
1. Scroll to AI Prediction Panel
2. Click different timeframe buttons (15min, 30min, 1hr, etc.)
3. See how predictions change

### Test 3: Run Backtesting
1. Scroll to Backtesting & Accuracy section
2. Select a timeframe (start with 30min)
3. Click "Run Backtest"
4. Wait 20-30 seconds
5. Review accuracy metrics

### Test 4: Understand Technical Indicators
1. Look at RSI gauge on left sidebar
   - >70 = Overbought (red zone)
   - <30 = Oversold (green zone)
2. Check MACD on right sidebar
   - Bullish = Green signal
   - Bearish = Red signal
3. View Bollinger Bands on main chart
   - Price near upper band = potential resistance
   - Price near lower band = potential support

## Interpreting Results

### Good Prediction Confidence
- **80-100%**: Very high confidence, strong model agreement
- **60-79%**: Good confidence, reliable signal
- **40-59%**: Moderate confidence, use caution
- **<40%**: Low confidence, highly uncertain

### Good Backtest Results
- **Direction Accuracy >70%**: Excellent for trading
- **Direction Accuracy 60-70%**: Good, use with other analysis
- **Direction Accuracy <60%**: Not reliable enough

### Trading Signals
- **🟢 BUY**: Model predicts price increase (>0.5%)
- **🔴 SELL**: Model predicts price decrease (<-0.5%)
- **⚪ HOLD**: Model predicts small change (-0.5% to +0.5%)

## Troubleshooting

### Issue: API Rate Limit Error
**Solution**: Wait 60 seconds, the app has built-in rate limiting

### Issue: Model Training Takes Too Long
**Solution**: This is normal for first load (20-30 seconds)

### Issue: Predictions Not Showing
**Solution**: Ensure you have at least 7 days of historical data loaded

### Issue: Charts Not Rendering
**Solution**: Check browser console for errors, try refreshing

### Issue: "Insufficient data for training" Error
**Solution**: The API might be slow, wait and refresh

## API Information

### CoinGecko API Details
- **Base URL**: https://api.coingecko.com/api/v3
- **Rate Limit**: 50 calls per minute (free tier)
- **No API Key Required**: ✅
- **Endpoints Used**:
  - `/simple/price` - Current prices
  - `/coins/{id}/market_chart` - Historical data (7 days, hourly)
  - `/coins/{id}` - Coin details

### Data Update Frequency
- **Auto-refresh**: Every 60 seconds (if enabled)
- **Cache Duration**: 30 seconds for prices, 5 minutes for historical
- **Manual Refresh**: Available anytime via button

## Performance Tips

### Faster Load Times
1. Keep auto-refresh enabled to maintain cache
2. Avoid switching coins too frequently
3. Use browser cache (don't hard refresh)

### Better Predictions
1. Wait for model to fully train (progress bar reaches 100%)
2. Use 30min or 1hr timeframes for best accuracy
3. Check multiple supporting factors before trading
4. Run backtests to validate model performance

## Next Steps

1. ✅ Explore all cryptocurrencies
2. ✅ Compare different timeframe predictions
3. ✅ Run backtests on each timeframe
4. ✅ Understand technical indicators
5. ✅ Monitor accuracy over time

## Important Reminders

⚠️ **This is for educational purposes only**
- Not financial advice
- Do your own research
- Never invest more than you can afford to lose
- Cryptocurrency markets are highly volatile

## Need Help?

- Read the full [README.md](README.md)
- Check the [plan.md](plan.md) for implementation details
- Review code comments in source files
- Test with small amounts first

---

**Ready to predict? Run `npm run dev` and start exploring!** 🚀
