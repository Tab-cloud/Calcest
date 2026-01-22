import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createAdmin() {
  const passwordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.adminUser.upsert({
    where: { email: 'admin@calcest.com' },
    update: {},
    create: {
      email: 'admin@calcest.com',
      passwordHash,
      name: 'Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log('✅ 管理员用户创建成功！');
  console.log('   邮箱: admin@calcest.com');
  console.log('   密码: admin123');
  console.log('   角色: ADMIN');
  console.log('');

  // 创建一个测试项目
  const project = await prisma.project.upsert({
    where: { code: 'test_project' },
    update: {},
    create: {
      name: '测试项目',
      code: 'test_project',
      apiKey: 'ck_test_demo_api_key_please_change_in_production',
      status: 'ACTIVE',
    },
  });

  console.log('✅ 测试项目创建成功！');
  console.log('   项目名称: 测试项目');
  console.log('   项目代码: test_project');
  console.log('   API Key: ck_test_demo_api_key_please_change_in_production');
  console.log('');

  await prisma.$disconnect();
}

createAdmin().catch(console.error);
