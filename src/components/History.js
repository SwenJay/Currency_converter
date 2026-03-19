import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const History = () => {
  const [currencies, setCurrencies] = useState([]);
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('LKR');
  const [historyData, setHistoryData] = useState([]);
  const [latestRate, setLatestRate] = useState(null);

  // Load currency symbols
  useEffect(() => {
    axios.get('https://api.exchangerate.host/symbols')
      .then(res => {
        setCurrencies(Object.keys(res.data.symbols));
      })
      .catch(err => console.error('Failed to fetch currencies', err));
  }, []);

  // Load historical data
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - 7);
        const format = d => d.toISOString().split('T')[0];

        const url = `https://api.exchangerate.host/timeseries?start_date=${format(startDate)}&end_date=${format(endDate)}&base=${fromCurrency}&symbols=${toCurrency}`;
        const res = await axios.get(url);

        const chartData = Object.keys(res.data.rates).map(date => ({
          date,
          rate: res.data.rates[date][toCurrency]
        }));

        setHistoryData(chartData);

        const latest = chartData[chartData.length - 1]?.rate;
        setLatestRate(latest);
      } catch (err) {
        console.error('Error fetching history', err);
      }
    };

    if (fromCurrency && toCurrency) fetchHistory();
  }, [fromCurrency, toCurrency]);

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white shadow-md rounded-xl">
      <h2 className="text-2xl font-bold text-center text-blue-700 mb-6">Currency Exchange History</h2>

      <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
        <div>
          <label className="block text-sm font-medium mb-1">From Currency</label>
          <select
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value)}
            className="border p-2 rounded-md w-full"
          >
            {currencies.map(cur => (
              <option key={cur} value={cur}>{cur}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">To Currency</label>
          <select
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value)}
            className="border p-2 rounded-md w-full"
          >
            {currencies.map(cur => (
              <option key={cur} value={cur}>{cur}</option>
            ))}
          </select>
        </div>
      </div>

      {latestRate && (
        <div className="text-center mb-4">
          <span className="text-lg font-semibold text-gray-700">
            1 {fromCurrency} = {latestRate.toFixed(4)} {toCurrency}
          </span>
        </div>
      )}

      {historyData.length > 0 ? (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={historyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={['auto', 'auto']} />
            <Tooltip />
            <Line type="monotone" dataKey="rate" stroke="#2563eb" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-center text-gray-500">Loading chart...</p>
      )}
    </div>
  );
};

export default History;
