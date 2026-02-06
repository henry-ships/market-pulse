// Vercel serverless function to proxy Massive API calls
// Keeps API key secure on server side

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  
  const API_KEY = process.env.MASSIVE_API_KEY;
  const BASE_URL = 'https://api.massive.com';
  
  try {
    // Fetch gainers, losers, and major tickers in parallel
    const [gainersRes, losersRes, majorRes] = await Promise.all([
      fetch(`${BASE_URL}/v2/snapshot/locale/us/markets/stocks/gainers`, {
        headers: { 'Authorization': `Bearer ${API_KEY}` }
      }),
      fetch(`${BASE_URL}/v2/snapshot/locale/us/markets/stocks/losers`, {
        headers: { 'Authorization': `Bearer ${API_KEY}` }
      }),
      fetch(`${BASE_URL}/v2/snapshot/locale/us/markets/stocks/tickers?tickers=AAPL,NVDA,TSLA,MSFT,GOOG,AMZN,META,AMD,NFLX,SPY`, {
        headers: { 'Authorization': `Bearer ${API_KEY}` }
      })
    ]);
    
    const [gainers, losers, major] = await Promise.all([
      gainersRes.json(),
      losersRes.json(),
      majorRes.json()
    ]);
    
    // Filter out penny stocks (< $1) and OTC for cleaner results
    const filterTickers = (tickers) => {
      if (!tickers) return [];
      return tickers
        .filter(t => t.day && t.day.c >= 1 && t.day.v >= 100000)
        .slice(0, 10);
    };
    
    res.status(200).json({
      gainers: filterTickers(gainers.tickers),
      losers: filterTickers(losers.tickers),
      major: major.tickers || [],
      timestamp: Date.now()
    });
    
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Failed to fetch market data' });
  }
}
