require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 8080;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n🚀 FlowGrid API running on http://localhost:${PORT}`);
    console.log(`📋 API base: http://localhost:${PORT}/api/v1`);
    console.log(`🌍 Env: ${process.env.NODE_ENV}\n`);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
