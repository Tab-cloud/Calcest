import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

// 创建 Prisma 客户端单例
let prisma: PrismaClient;

declare global {
  var __prisma: PrismaClient | undefined;
}

if (env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // 在开发环境中使用全局变量以避免热重载时创建多个实例
  if (!global.__prisma) {
    prisma = new PrismaClient({
      log: env.LOG_LEVEL === 'debug' ? ['query', 'error', 'warn'] : ['error'],
    });
    global.__prisma = prisma;
  } else {
    prisma = global.__prisma;
  }
}

// 优雅关闭
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

export { prisma };
