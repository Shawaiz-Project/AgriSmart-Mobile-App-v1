const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { requestId } = require('./middleware/request-id');
const { errorHandler, notFound } = require('./middleware/error');
const app = express();
// Public listing, QR, and profile images are intentionally consumed by the Expo
// web app on a different local origin during development. Helmet's default
// same-origin resource policy blocks those images even though API CORS succeeds.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin:true, credentials:true }));
app.use(express.json({ limit:'10mb' }));
app.use(express.urlencoded({ extended:true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/media', express.static(path.resolve(process.env.PUBLIC_UPLOAD_DIR || './uploads/public')));
app.use(requestId);
app.get('/health', (_req,res)=>res.json({ ok:true, service:'agrismart-api' }));
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/farms', require('./routes/farms'));
app.use('/api/v1/crops', require('./routes/crops'));
app.use('/api/v1/marketplace', require('./routes/marketplace'));
app.use('/api/v1/orders', require('./routes/orders'));
app.use('/api/v1/notifications', require('./routes/notifications'));
app.use('/api/v1/market-prices', require('./routes/market-prices'));
app.use('/api/v1/amis', require('./routes/amis'));
app.use('/api/v1/weather', require('./routes/weather'));
app.use('/api/v1/ai', require('./routes/ai'));
app.use('/api/v1/dashboard', require('./routes/dashboard'));
app.use('/api/v1/support', require('./routes/support'));
app.use('/api/v1/subscriptions', require('./routes/subscriptions'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use(notFound); app.use(errorHandler);
module.exports = app;
