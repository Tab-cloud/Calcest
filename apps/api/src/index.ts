import app from './routes/index.js';
import { env } from './config/index.js';
import { logger } from './utils/logger.js';
import { prisma } from './config/database.js';

const server = {
  port: env.API_PORT,
  hostname: '0.0.0.0',
  fetch: app.fetch,
};

logger.info({
  message: 'Starting Calcest API server',
  port: env.API_PORT,
  env: env.NODE_ENV,
});

// 测试数据库连接
prisma
  .$connect()
  .then(() => {
    logger.info('Database connected successfully');
  })
  .catch((error) => {
    logger.error('Failed to connect to database:', error);
    process.exit(1);
  });

// 启动服务器
Bun.serve(server);

logger.info(`Server running on http://localhost:${env.API_PORT}`);

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

export default app;
