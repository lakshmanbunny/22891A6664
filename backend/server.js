const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use(cors());
const urlDatabase = new Map();
const clickDatabase = new Map();

const loggingMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip || req.connection.remoteAddress;
  
  console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);
  
  if (method === 'POST' && req.body) {
    console.log(`[${timestamp}] Request Body:`, JSON.stringify(req.body));
  }
  
  const originalJson = res.json;
  res.json = function(data) {
    console.log(`[${timestamp}] Response Status: ${res.statusCode}`);
    console.log(`[${timestamp}] Response Body:`, JSON.stringify(data));
    return originalJson.call(this, data);
  };
  
  next();
};

app.use(loggingMiddleware);

const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

const generateShortCode = () => {
  return crypto.randomBytes(4).toString('hex');
};

const isValidShortCode = (code) => {
  return /^[a-zA-Z0-9]{6,10}$/.test(code);
};


app.post('/shorturls', (req, res) => {
  try {
    const { url, validity, shortcode } = req.body;
    
    if (!url) {
      return res.status(400).json({
        error: 'URL is required',
        message: 'Please provide a valid URL to shorten'
      });
    }
    
    if (!isValidUrl(url)) {
      return res.status(400).json({
        error: 'Invalid URL format',
        message: 'Please provide a valid URL with proper format (e.g., https://example.com)'
      });
    }
    
    let validityMinutes = 30; 
    if (validity !== undefined) {
      if (!Number.isInteger(validity) || validity <= 0) {
        return res.status(400).json({
          error: 'Invalid validity period',
          message: 'Validity must be a positive integer representing minutes'
        });
      }
      validityMinutes = validity;
    }
    
    let finalShortCode;
    if (shortcode) {
      if (!isValidShortCode(shortcode)) {
        return res.status(400).json({
          error: 'Invalid shortcode format',
          message: 'Shortcode must be alphanumeric and 6-10 characters long'
        });
      }
      
      if (urlDatabase.has(shortcode)) {
        return res.status(409).json({
          error: 'Shortcode already exists',
          message: 'Please choose a different shortcode'
        });
      }
      
      finalShortCode = shortcode;
    } else {
      do {
        finalShortCode = generateShortCode();
      } while (urlDatabase.has(finalShortCode));
    }
    
    const now = new Date();
    const expiry = new Date(now.getTime() + validityMinutes * 60 * 1000);
    
    const urlData = {
      originalUrl: url,
      shortCode: finalShortCode,
      createdAt: now.toISOString(),
      expiresAt: expiry.toISOString(),
      clickCount: 0
    };
    
    urlDatabase.set(finalShortCode, urlData);
    clickDatabase.set(finalShortCode, []);
    
    res.status(201).json({
      shortLink: `http://localhost:${PORT}/${finalShortCode}`,
      expiry: expiry.toISOString()
    });
    
  } catch (error) {
    console.error('Error creating short URL:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create short URL'
    });
  }
});
app.get('/shorturls/:shortcode', (req, res) => {
  try {
    const { shortcode } = req.params;
    
    if (!urlDatabase.has(shortcode)) {
      return res.status(404).json({
        error: 'Short URL not found',
        message: 'The specified shortcode does not exist'
      });
    }
    
    const urlData = urlDatabase.get(shortcode);
    const clicks = clickDatabase.get(shortcode) || [];
    
    res.json({
      originalUrl: urlData.originalUrl,
      shortCode: urlData.shortCode,
      createdAt: urlData.createdAt,
      expiresAt: urlData.expiresAt,
      clickCount: urlData.clickCount,
      clicks: clicks.map(click => ({
        timestamp: click.timestamp,
        source: click.source,
        location: click.location
      }))
    });
    
  } catch (error) {
    console.error('Error retrieving statistics:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve statistics'
    });
  }
});

app.get('/:shortcode', (req, res) => {
  try {
    const { shortcode } = req.params;
    
    if (!urlDatabase.has(shortcode)) {
      return res.status(404).json({
        error: 'Short URL not found',
        message: 'The specified shortcode does not exist'
      });
    }
    
    const urlData = urlDatabase.get(shortcode);
    const now = new Date();
    
    if (now > new Date(urlData.expiresAt)) {
      return res.status(410).json({
        error: 'Short URL expired',
        message: 'This short URL has expired and is no longer valid'
      });
    }
   
    const clickData = {
      timestamp: now.toISOString(),
      source: req.get('Referer') || 'direct',
      location: 'Unknown', 
      userAgent: req.get('User-Agent')
    };
    
    const clicks = clickDatabase.get(shortcode);
    clicks.push(clickData);
    clickDatabase.set(shortcode, clicks);
   
    urlData.clickCount++;
    urlDatabase.set(shortcode, urlData);
    res.redirect(301, urlData.originalUrl);
    
  } catch (error) {
    console.error('Error handling redirect:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process redirect'
    });
  }
});

app.get('/api/urls', (req, res) => {
  try {
    const urls = Array.from(urlDatabase.values()).map(url => ({
      ...url,
      shortLink: `http://localhost:${PORT}/${url.shortCode}`
    }));
    res.json(urls);
  } catch (error) {
    console.error('Error retrieving URLs:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve URLs'
    });
  }
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'Something went wrong'
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested resource was not found'
  });
});

app.listen(PORT, () => {
  console.log(`URL Shortener Microservice running on http://localhost:${PORT}`);
  console.log('API Endpoints:');
  console.log('POST /shorturls - Create short URL');
  console.log('GET /shorturls/:shortcode - Get URL statistics');
  console.log('GET /:shortcode - Redirect to original URL');
  console.log('GET /api/urls - Get all URLs (for frontend)');
});