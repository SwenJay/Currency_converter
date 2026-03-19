import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { ArrowLeftRight, TrendingUp, Clock, Trash2, BarChart3, DollarSign, RefreshCw, Palette, Sun, Moon, Droplets, MapPin, WifiOff, Wifi, AlertCircle } from 'lucide-react';

const Converter = () => {
  const [rates, setRates] = useState({});
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [conversionHistory, setConversionHistory] = useState([]);
  const [showChart, setShowChart] = useState(false);
  const [theme, setTheme] = useState('light');
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [isUsingCache, setIsUsingCache] = useState(false);
  const [cacheExpiry, setCacheExpiry] = useState(null);

  // In-memory cache storage
  const [memoryCache, setMemoryCache] = useState({
    rates: {},
    timestamp: null,
    expiry: null,
    history: []
  });

  const themes = {
    light: {
      name: 'Light',
      icon: Sun,
      bodyClass: 'bg-light',
      cardClass: 'bg-white',
      headerClass: 'bg-white border-bottom',
      textClass: 'text-dark',
      textSecondaryClass: 'text-muted',
      borderClass: 'border-light',
      buttonClass: 'btn-primary',
      buttonSecondaryClass: 'btn-outline-secondary',
      accentClass: 'bg-primary bg-opacity-10 border-primary text-primary',
      chart: '#0d6efd',
      shadowClass: 'shadow-sm'
    },
    dark: {
      name: 'Dark',
      icon: Moon,
      bodyClass: 'bg-dark',
      cardClass: 'bg-dark',
      headerClass: 'bg-dark border-bottom border-secondary',
      textClass: 'text-light',
      textSecondaryClass: 'text-light text-opacity-75',
      borderClass: 'border-secondary',
      buttonClass: 'btn-primary',
      buttonSecondaryClass: 'btn-outline-light',
      accentClass: 'bg-primary bg-opacity-25 border-primary text-light',
      chart: '#6ea8fe',
      shadowClass: 'shadow'
    },
    blue: {
      name: 'Ocean',
      icon: Droplets,
      bodyClass: 'bg-primary bg-opacity-10',
      cardClass: 'bg-white',
      headerClass: 'bg-primary text-white',
      textClass: 'text-dark',
      textSecondaryClass: 'text-muted',
      borderClass: 'border-primary',
      buttonClass: 'btn-primary',
      buttonSecondaryClass: 'btn-outline-primary',
      accentClass: 'bg-primary bg-opacity-10 border-primary text-primary',
      chart: '#0d6efd',
      shadowClass: 'shadow-sm'
    }
  };

  const currentTheme = themes[theme];

  useEffect(() => {
    // Apply theme to body
    document.body.className = currentTheme.bodyClass;
    
    return () => {
      document.body.className = '';
    };
  }, [theme]);

  // Network status detection
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log('Network: Online');
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      console.log('Network: Offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load cached data on component mount
  useEffect(() => {
    const loadCachedData = () => {
      try {
        if (Object.keys(memoryCache.rates).length > 0) {
          setRates(memoryCache.rates);
          setLastUpdateTime(memoryCache.timestamp ? new Date(memoryCache.timestamp) : null);
          setCacheExpiry(memoryCache.expiry ? new Date(memoryCache.expiry) : null);
          setConversionHistory(memoryCache.history || []);
          
          // Check if cache is still valid (24 hours)
          if (memoryCache.expiry && new Date() < new Date(memoryCache.expiry)) {
            setIsUsingCache(true);
            setLoading(false);
            return true;
          }
        }
        return false;
      } catch (error) {
        console.error('Error loading cached data:', error);
        return false;
      }
    };

    const hasValidCache = loadCachedData();
    
    if (!hasValidCache && isOnline) {
      // If no valid cache and online, fetch fresh data
      fetchRates();
    } else if (!hasValidCache && !isOnline) {
      // If no cache and offline, use fallback
      setIsUsingCache(true);
      setLoading(false);
    }
  }, []);

  const saveToCache = (ratesData, historyData = null) => {
    try {
      const now = new Date();
      const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now
      
      setMemoryCache(prev => ({
        ...prev,
        rates: ratesData,
        timestamp: now.toISOString(),
        expiry: expiry.toISOString(),
        history: historyData !== null ? historyData : prev.history
      }));
      
      setLastUpdateTime(now);
      setCacheExpiry(expiry);
    } catch (error) {
      console.error('Error saving to cache:', error);
    }
  };

  const fetchRates = async () => {
    if (!isOnline) {
      console.log('Offline: Using cached rates');
      setIsUsingCache(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setIsUsingCache(false);

    try {
      const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
      const data = await res.json();

      if (data && data.rates) {
        setRates(data.rates);
        saveToCache(data.rates, conversionHistory);
        setLoading(false);
        return;
      }

      throw new Error("Invalid response");
    } catch (err) {
      console.warn("Fetch failed, using fallback/cached rates...", err);
      setIsUsingCache(true);

      // Try to use cached rates first
      if (Object.keys(memoryCache.rates).length > 0) {
        setRates(memoryCache.rates);
      } else {
        // Use fallback rates if no cache
        const fallbackRates = {
          'USD': 1,
          'EUR': 0.85,
          'GBP': 0.73,
          'JPY': 110.5,
          'CAD': 1.25,
          'AUD': 1.35,
          'CHF': 0.92,
          'CNY': 6.45,
          'INR': 74.2,
          'LKR': 301.70,
          'BRL': 5.2,
          'KRW': 1200,
          'SGD': 1.35,
          'MXN': 20.1,
          'ZAR': 14.8,
          'RUB': 75.0
        };

        setRates(fallbackRates);
        saveToCache(fallbackRates, conversionHistory);
      }
      
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, [fromCurrency, isOnline]);

  const convert = () => {
    setConverting(true);
    const rate = rates[toCurrency];

    setTimeout(() => {
      const convertedAmount = (amount * rate).toFixed(2);
      setResult(convertedAmount);

      const newHistoryEntry = {
        id: Date.now(),
        timestamp: new Date().toLocaleString(),
        fromCurrency,
        toCurrency,
        amount: parseFloat(amount),
        result: parseFloat(convertedAmount),
        rate: rate,
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString()
      };

      setConversionHistory(prev => {
        const newHistory = [newHistoryEntry, ...prev.slice(0, 19)];
        saveToCache(rates, newHistory);
        return newHistory;
      });
      setConverting(false);
    }, 800);
  };

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  const clearHistory = () => {
    setConversionHistory([]);
    setMemoryCache(prev => ({ ...prev, history: [] }));
  };

  const refreshRates = () => {
    if (isOnline) {
      fetchRates();
    }
  };

  const formatTime = (date) => {
    return date ? date.toLocaleString() : 'Unknown';
  };

  const isCacheExpired = () => {
    return cacheExpiry && new Date() > cacheExpiry;
  };

  const getCacheStatus = () => {
    if (!lastUpdateTime) return 'No data';
    if (isUsingCache && !isOnline) return 'Offline - Using cached data';
    if (isUsingCache && isCacheExpired()) return 'Cache expired - Using last known rates';
    if (isUsingCache) return 'Using cached data';
    return 'Live data';
  };

  const NetworkStatus = () => (
    <div className="d-flex align-items-center">
      {isOnline ? (
        <div className="d-flex align-items-center text-success">
          <Wifi size={16} className="me-1" />
          <small>Online</small>
        </div>
      ) : (
        <div className="d-flex align-items-center text-danger">
          <WifiOff size={16} className="me-1" />
          <small>Offline</small>
        </div>
      )}
    </div>
  );

  const CacheStatus = () => (
    <div className="d-flex align-items-center">
      {(isUsingCache || !isOnline) && (
        <div className="d-flex align-items-center text-warning me-3">
          <AlertCircle size={16} className="me-1" />
          <small>{getCacheStatus()}</small>
        </div>
      )}
      {lastUpdateTime && (
        <small className={`${currentTheme.textSecondaryClass}`}>
          Last updated: {formatTime(lastUpdateTime)}
        </small>
      )}
    </div>
  );

  const chartData = conversionHistory.slice(0, 10).reverse().map((entry, index) => ({
    conversion: `#${index + 1}`,
    rate: entry.rate,
    amount: entry.amount,
    result: entry.result,
    pair: `${entry.fromCurrency}/${entry.toCurrency}`,
    time: entry.time.split(':').slice(0, 2).join(':')
  }));

  const ThemeSelector = () => (
    <div className="dropdown">
      <button
        className={`btn ${currentTheme.buttonSecondaryClass} dropdown-toggle d-flex align-items-center`}
        type="button"
        onClick={() => setShowThemeSelector(!showThemeSelector)}
      >
        <Palette className="me-2" size={16} />
        Theme
      </button>
      
      {showThemeSelector && (
        <div className={`dropdown-menu show position-absolute end-0 ${currentTheme.shadowClass}`} style={{zIndex: 1050}}>
          {Object.entries(themes).map(([key, themeOption]) => {
            const IconComponent = themeOption.icon;
            return (
              <button
                key={key}
                className={`dropdown-item d-flex align-items-center ${theme === key ? 'active' : ''}`}
                onClick={() => {
                  setTheme(key);
                  setShowThemeSelector(false);
                }}
              >
                <IconComponent className="me-2" size={16} />
                {themeOption.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-vh-100">
      {/* Header */}
      <div className={`${currentTheme.headerClass} ${currentTheme.shadowClass}`}>
        <div className="container-fluid">
          <div className="row align-items-center py-3">
            <div className="col-md-6">
              <div className="d-flex align-items-center">
                <div className={`${theme === 'blue' ? 'bg-white bg-opacity-25' : 'bg-primary'} p-2 rounded me-3`}>
                  <DollarSign className="text-white" size={24} />
                </div>
                <h1 className={`h4 mb-0 ${theme === 'blue' ? 'text-white' : currentTheme.textClass}`}>
                  Currency Converter
                </h1>
              </div>
            </div>
            <div className="col-md-6">
              <div className="d-flex align-items-center justify-content-end">
                <NetworkStatus />
                <div className="mx-3">
                  <CacheStatus />
                </div>
                <ThemeSelector />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid py-4">
        <div className="row g-4">
          {/* Main Converter Card */}
          <div className="col-lg-8">
            <div className={`card ${currentTheme.cardClass} ${currentTheme.shadowClass} position-relative`}>
              {loading && (
                <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-75" style={{zIndex: 10}}>
                  <div className="d-flex align-items-center">
                    <div className="spinner-border spinner-border-sm text-primary me-2" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className={`small ${currentTheme.textSecondaryClass}`}>Loading rates...</span>
                  </div>
                </div>
              )}

              <div className="card-body p-4">
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <h2 className={`h5 ${currentTheme.textClass} mb-2`}>Convert Currency</h2>
                      <p className={`small ${currentTheme.textSecondaryClass} mb-0`}>
                        {isOnline ? 'Get real-time exchange rates' : 'Using cached exchange rates'}
                      </p>
                    </div>
                    {isOnline && (
                      <button
                        onClick={refreshRates}
                        className={`btn btn-sm ${currentTheme.buttonSecondaryClass}`}
                        disabled={loading}
                      >
                        <RefreshCw size={14} className={loading ? 'spinner-border spinner-border-sm' : ''} />
                      </button>
                    )}
                  </div>
                  
                  {/* Offline Warning */}
                  {!isOnline && (
                    <div className="alert alert-warning d-flex align-items-center mt-3" role="alert">
                      <WifiOff size={16} className="me-2" />
                      <div>
                        <small>
                          You're currently offline. Showing cached exchange rates from {formatTime(lastUpdateTime)}.
                          {isCacheExpired() && ' (Cache expired - rates may be outdated)'}
                        </small>
                      </div>
                    </div>
                  )}
                  
                  {/* Cache Expired Warning */}
                  {isOnline && isUsingCache && isCacheExpired() && (
                    <div className="alert alert-info d-flex align-items-center mt-3" role="alert">
                      <AlertCircle size={16} className="me-2" />
                      <div>
                        <small>
                          Cache expired. Click refresh to get latest rates.
                        </small>
                      </div>
                    </div>
                  )}
                </div>

                {/* Amount Input */}
                <div className="mb-4">
                  <label className={`form-label ${currentTheme.textClass}`}>Amount</label>
                  <input
                    type="number"
                    className="form-control form-control-lg"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="Enter amount"
                  />
                </div>

                {/* Currency Selection */}
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className={`form-label ${currentTheme.textClass}`}>From</label>
                    <select
                      className="form-select form-select-lg"
                      value={fromCurrency}
                      onChange={e => setFromCurrency(e.target.value)}
                    >
                      {Object.keys(rates).map(currency => (
                        <option key={currency} value={currency}>
                          {currency} - {getCurrencyName(currency)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className={`form-label ${currentTheme.textClass}`}>To</label>
                    <select
                      className="form-select form-select-lg"
                      value={toCurrency}
                      onChange={e => setToCurrency(e.target.value)}
                    >
                      {Object.keys(rates).map(currency => (
                        <option key={currency} value={currency}>
                          {currency} - {getCurrencyName(currency)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Swap Button */}
                <div className="text-center mb-4">
                  <button
                    onClick={swapCurrencies}
                    className={`btn ${currentTheme.buttonSecondaryClass} d-inline-flex align-items-center`}
                  >
                    <ArrowLeftRight className="me-2" size={16} />
                    Swap
                  </button>
                </div>

                {/* Convert Button */}
                <button
                  onClick={convert}
                  disabled={converting || loading}
                  className={`btn ${currentTheme.buttonClass} w-100 btn-lg d-flex align-items-center justify-content-center`}
                >
                  {converting ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-2" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      Converting...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="me-2" size={16} />
                      Convert
                    </>
                  )}
                </button>

                {/* Result */}
                {result && (
                  <div className={`alert ${currentTheme.accentClass} border mt-4`}>
                    <div className="text-center">
                      <div className="h2 fw-bold mb-2">
                        {formatNumber(result)} {toCurrency}
                      </div>
                      <small className="text-muted">
                        1 {fromCurrency} = {(rates[toCurrency] || 1).toFixed(4)} {toCurrency}
                      </small>
                    </div>
                  </div>
                )}

                {/* Chart Toggle */}
                {conversionHistory.length > 0 && (
                  <div className="border-top pt-4 mt-4">
                    <button
                      onClick={() => setShowChart(!showChart)}
                      className={`btn btn-link p-0 d-flex align-items-center text-decoration-none text-primary`}
                    >
                      <BarChart3 className="me-2" size={16} />
                      {showChart ? 'Hide Chart' : 'Show Chart'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Chart Section */}
            {showChart && conversionHistory.length > 0 && (
              <div className={`card ${currentTheme.cardClass} ${currentTheme.shadowClass} mt-4`}>
                <div className="card-body p-4">
                  <div className="d-flex align-items-center mb-4">
                    <TrendingUp className="me-2 text-primary" size={20} />
                    <h3 className={`h5 mb-0 ${currentTheme.textClass}`}>Exchange Rate History</h3>
                  </div>
                  
                  <div style={{height: '320px'}}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={currentTheme.chart} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={currentTheme.chart} stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#6c757d' : '#dee2e6'} />
                        <XAxis
                          dataKey="time"
                          tick={{ fontSize: 12, fill: theme === 'dark' ? '#adb5bd' : '#6c757d' }}
                          stroke={theme === 'dark' ? '#6c757d' : '#adb5bd'}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: theme === 'dark' ? '#adb5bd' : '#6c757d' }}
                          stroke={theme === 'dark' ? '#6c757d' : '#adb5bd'}
                        />
                        <Tooltip
                          contentStyle={{
                            background: theme === 'dark' ? '#212529' : 'white',
                            border: `1px solid ${theme === 'dark' ? '#495057' : '#dee2e6'}`,
                            borderRadius: '0.375rem',
                            boxShadow: '0 0.125rem 0.25rem rgba(0, 0, 0, 0.075)',
                            color: theme === 'dark' ? '#f8f9fa' : '#212529'
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="rate"
                          stroke={currentTheme.chart}
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorRate)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* History Sidebar */}
          <div className="col-lg-4">
            <div className={`card ${currentTheme.cardClass} ${currentTheme.shadowClass}`}>
              <div className="card-body p-4">
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <div className="d-flex align-items-center">
                    <Clock className={`me-2 ${currentTheme.textSecondaryClass}`} size={20} />
                    <h3 className={`h5 mb-0 ${currentTheme.textClass}`}>Recent Conversions</h3>
                  </div>
                  {conversionHistory.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className="btn btn-link p-0 text-danger"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                {conversionHistory.length === 0 ? (
                  <div className="text-center py-5">
                    <BarChart3 className={`mb-3 ${currentTheme.textSecondaryClass}`} size={48} />
                    <p className={`small ${currentTheme.textSecondaryClass} mb-1`}>No conversions yet</p>
                    <p className={`small ${currentTheme.textSecondaryClass} mb-0`}>Start converting to see history</p>
                  </div>
                ) : (
                  <div className="overflow-auto" style={{maxHeight: '400px'}}>
                    {conversionHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className={`border rounded p-3 mb-3 ${
                          theme === 'dark' ? 'bg-secondary bg-opacity-25 border-secondary' : 
                          theme === 'blue' ? 'bg-info bg-opacity-10 border-info' :
                          'bg-light border-light'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <span className={`small fw-medium ${currentTheme.textClass}`}>
                            {formatNumber(entry.amount)} {entry.fromCurrency}
                          </span>
                          <span className={`small ${currentTheme.textSecondaryClass}`}>
                            {entry.time.split(':').slice(0, 2).join(':')}
                          </span>
                        </div>
                        <div className="d-flex align-items-center mb-2">
                          <ArrowLeftRight className={`me-2 ${currentTheme.textSecondaryClass}`} size={14} />
                          <span className={`small fw-medium ${currentTheme.textClass}`}>
                            {formatNumber(entry.result)} {entry.toCurrency}
                          </span>
                        </div>
                        <div className={`small ${currentTheme.textSecondaryClass}`}>
                          Rate: {entry.rate.toFixed(4)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function getCurrencyName(code) {
  const names = {
    'USD': 'US Dollar',
    'EUR': 'Euro',
    'GBP': 'British Pound',
    'JPY': 'Japanese Yen',
    'CAD': 'Canadian Dollar',
    'AUD': 'Australian Dollar',
    'CHF': 'Swiss Franc',
    'CNY': 'Chinese Yuan',
    'INR': 'Indian Rupee',
    'BRL': 'Brazilian Real',
    'KRW': 'South Korean Won',
    'SGD': 'Singapore Dollar',
    'MXN': 'Mexican Peso',
    'ZAR': 'South African Rand',
    'RUB': 'Russian Ruble',
    'LKR': 'Sri Lankan Rupee'
  };
  return names[code] || code;
}

export default Converter;