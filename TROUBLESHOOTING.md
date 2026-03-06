# 🔧 Troubleshooting Guide

## Common Issues & Solutions

### ❌ "Rate limit exceeded" Error

**Problem**: CoinGecko API returns 429 status code

**Why it happens**:
- CoinGecko free API allows 50 calls per minute
- Multiple requests happening too quickly
- Browser made requests before app loaded

**Solutions**:

1. **Wait 60 seconds** - The easiest fix
   ```
   Rate limits reset every minute
   ```

2. **Check browser console** for logs:
   ```
   Open DevTools (F12) → Console tab
   Look for: "Rate limit hit. Waiting X seconds..."
   ```

3. **Clear cache and wait**:
   - Close the app tab
   - Wait 1-2 minutes
   - Reopen the app
   - Data will load fresh

4. **Use cached data**:
   - The app caches data for 30 seconds (prices) and 5 minutes (historical)
   - If you see data, it's using cache - this is good!
   - Avoid clicking "Refresh" too frequently

### ❌ Data Not Loading / Infinite Loading

**Problem**: App shows "Loading market data..." forever

**Solutions**:

1. **Check Network Tab**:
   - Open DevTools (F12) → Network tab
   - Look for requests to `api.coingecko.com`
   - Check if they're returning 200 (success) or errors

2. **Check Console for errors**:
   ```javascript
   Look for:
   - "API Error"
   - "Fetch error"
   - "CORS error"
   ```

3. **Verify API endpoint**:
   - Test manually: https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd
   - Should return JSON data
   - If it works in browser, app should work too

4. **Restart dev server**:
   ```bash
   Ctrl+C (stop server)
   npm run dev (restart)
   ```

### ❌ Charts Not Displaying

**Problem**: Empty chart area or "Loading chart data..."

**Solutions**:

1. **Wait for data to load**:
   - Charts render after data loads
   - Check if price display shows data
   - If price shows, charts should follow

2. **Check browser console**:
   - Look for Recharts errors
   - Verify historicalData has prices

3. **Try different cryptocurrency**:
   - Switch coin from dropdown
   - Some coins may have data issues

### ❌ AI Model Training Fails

**Problem**: "Failed to generate predictions" error

**Solutions**:

1. **Insufficient data**:
   ```
   Model needs at least 60 data points (7 days hourly)
   Wait for full historical data to load
   ```

2. **TensorFlow.js issues**:
   - Refresh the page
   - Check if WebGL is supported in browser
   - Try different browser (Chrome/Edge recommended)

3. **Memory issues**:
   - Close other tabs
   - Training uses significant memory
   - Check browser task manager

### ❌ Predictions Not Showing

**Problem**: "Predictions will be available shortly..." stays forever

**Solutions**:

1. **Wait for training**:
   - Model training takes 20-30 seconds
   - Look for progress bar showing training
   - Check console for training logs

2. **Check data loaded**:
   - Ensure prices and volume data exists
   - Technical indicators should show first
   - Charts should be visible

3. **Manually trigger**:
   - Click "Refresh" button in header
   - Switch to different coin and back
   - Restart browser tab

### ❌ Backtesting Takes Too Long

**Problem**: Backtest stuck or very slow

**Solutions**:

1. **This is normal**:
   - Backtesting runs ~50-100 predictions
   - Each prediction trains mini-model
   - Can take 30-60 seconds

2. **Reduce timeframe**:
   - Use 15min or 30min instead of longer
   - Fewer data points = faster backtest

3. **Wait patiently**:
   - Watch progress bar
   - Don't close tab during backtest
   - Results are worth the wait!

## API-Specific Issues

### CoinGecko API Status

Check API status:
1. Visit: https://status.coingecko.com/
2. Verify API is operational
3. Check for maintenance notices

### Network Issues

1. **Check internet connection**:
   ```bash
   ping api.coingecko.com
   ```

2. **Firewall/VPN**:
   - Some networks block crypto APIs
   - Try without VPN
   - Check corporate firewall rules

3. **DNS issues**:
   - Try different DNS (8.8.8.8)
   - Flush DNS cache

## Browser-Specific Issues

### Chrome/Edge
✅ **Recommended** - Best TensorFlow.js support
- Enable hardware acceleration
- Check for WebGL support: chrome://gpu

### Firefox
⚠️ **Works** - May be slower for ML
- Enable WebGL in about:config
- Performance may vary

### Safari
⚠️ **Limited** - TensorFlow.js support varies
- Update to latest macOS/iOS
- Some features may not work

## Performance Optimization

### Slow Loading
1. **Clear browser cache**: Ctrl+Shift+Delete
2. **Disable extensions**: Especially ad blockers
3. **Close other tabs**: Free up memory
4. **Use incognito mode**: Test without extensions

### High CPU Usage
1. **Normal during training**: CPU usage spikes to 80-100%
2. **Reduce epochs**: Edit `ensemblePredictor.js` line 89
   ```javascript
   epochs: 30, // reduce to 15 for faster training
   ```

### Memory Issues
1. **Close other apps**: Free RAM
2. **Restart browser**: Clear memory leaks
3. **Use task manager**: Monitor memory usage

## Development Issues

### npm install fails
```bash
# Clear cache
npm cache clean --force

# Delete node_modules
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### Build errors
```bash
# Check Node version
node --version  # Should be 18+

# Update npm
npm install -g npm@latest

# Clear Vite cache
rm -rf node_modules/.vite
```

### Port 3000 already in use
```bash
# Find process
lsof -ti:3000

# Kill process
kill -9 $(lsof -ti:3000)

# Or use different port
npm run dev -- --port 3001
```

## Debugging Tips

### Enable Verbose Logging

Console logs are already enabled in:
- `src/services/coinGeckoApi.js`
- `src/components/Dashboard.jsx`
- `src/services/mlPredictor.js`

Check browser console (F12) for detailed logs.

### Test API Manually

```bash
# Test current price
curl "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true"

# Test historical data
curl "https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=7&interval=hourly"
```

### Check Component Rendering

React DevTools:
1. Install React DevTools extension
2. Open DevTools → Components tab
3. Check Dashboard component state
4. Verify data props passed to children

## Still Having Issues?

### Quick Diagnostic Checklist

- [ ] Waited 60 seconds after rate limit error
- [ ] Checked browser console for errors
- [ ] Verified internet connection works
- [ ] Tested API endpoints manually
- [ ] Tried different browser
- [ ] Cleared cache and reloaded
- [ ] Restarted dev server
- [ ] Checked CoinGecko API status

### Get Help

1. **Check console logs** - Most errors show here
2. **Review code comments** - Inline documentation available
3. **Read README.md** - Full feature documentation
4. **Test with Bitcoin first** - Most reliable data

## Pro Tips

### Reduce API Calls

1. **Enable auto-refresh caching**:
   - Keep auto-refresh ON
   - Data caches for 30s-5min
   - Reduces manual refresh needs

2. **Don't switch coins rapidly**:
   - Each switch = 3 API calls
   - Wait for data to load fully

3. **Use browser caching**:
   - Don't hard refresh (Ctrl+Shift+R)
   - Normal refresh (F5) uses cache

### Optimal Usage Pattern

```
1. Open app → Wait 30s
2. View data and charts → Wait for training
3. See predictions → Review accuracy
4. Run backtest → Wait 30-60s
5. Review results → Make informed decisions

Avoid:
- Rapid coin switching
- Frequent manual refreshes
- Multiple browser tabs with app
```

### Best Practices

✅ **DO**:
- Let initial load complete fully
- Wait for training to finish
- Check console for helpful logs
- Use cache when possible

❌ **DON'T**:
- Refresh repeatedly
- Switch coins during training
- Run multiple backtests simultaneously
- Open app in multiple tabs

---

**Most issues resolve by waiting 60 seconds and refreshing once!** 🎯
