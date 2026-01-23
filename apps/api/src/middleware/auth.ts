import { Context, Next } from 'hono';
import { prisma } from '../config';
import { UnauthorizedError } from '../utils/error';
import type { Project } from '@prisma/client';

declare module 'hono' {
  interface ContextVariableMap {
    project: Project;
  }
}

export async function apiKeyAuth(c: Context, next: Next) {
  const apiKey = c.req.header('X-API-Key');

  if (!apiKey) {
    throw new UnauthorizedError('Missing API key');
  }

  const project = await prisma.project.findUnique({
    where: { apiKey },
  });

  if (!project) {
    throw new UnauthorizedError('Invalid API key');
  }

  if (!project.isActive) {
    throw new UnauthorizedError('Project is inactive');
  }

  c.set('project', project);
  await next();
}
