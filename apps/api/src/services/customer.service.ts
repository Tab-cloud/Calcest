import { prisma } from '../config';
import { NotFoundError, ConflictError } from '../utils/error';
import { PaginationParams, createPaginatedResult, getPaginationArgs, getOrderByArgs } from '../utils/pagination';
import type { Customer, Prisma } from '@prisma/client';

export interface CreateCustomerInput {
  projectId: string;
  email: string;
  name?: string;
  phone?: string;
  externalId?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateCustomerInput {
  name?: string;
  phone?: string;
  metadata?: Record<string, unknown>;
}

export async function createCustomer(input: CreateCustomerInput): Promise<Customer> {
  // Check for existing customer with same email
  const existing = await prisma.customer.findUnique({
    where: {
      projectId_email: {
        projectId: input.projectId,
        email: input.email,
      },
    },
  });

  if (existing) {
    throw new ConflictError(`Customer with email '${input.email}' already exists`);
  }

  // Check for duplicate externalId if provided
  if (input.externalId) {
    const existingExternal = await prisma.customer.findUnique({
      where: {
        projectId_externalId: {
          projectId: input.projectId,
          externalId: input.externalId,
        },
      },
    });

    if (existingExternal) {
      throw new ConflictError(`Customer with externalId '${input.externalId}' already exists`);
    }
  }

  return prisma.customer.create({
    data: {
      projectId: input.projectId,
      email: input.email,
      name: input.name,
      phone: input.phone,
      externalId: input.externalId,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });
}

export async function getCustomerById(projectId: string, customerId: string): Promise<Customer> {
  const customer = await prisma.customer.findFirst({
    where: {
      id: customerId,
      projectId,
    },
  });

  if (!customer) {
    throw new NotFoundError('Customer', customerId);
  }

  return customer;
}

export async function getCustomerByEmail(projectId: string, email: string): Promise<Customer | null> {
  return prisma.customer.findUnique({
    where: {
      projectId_email: {
        projectId,
        email,
      },
    },
  });
}

export async function getCustomerByExternalId(projectId: string, externalId: string): Promise<Customer | null> {
  return prisma.customer.findUnique({
    where: {
      projectId_externalId: {
        projectId,
        externalId,
      },
    },
  });
}

export async function listCustomers(projectId: string, params: PaginationParams) {
  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where: { projectId },
      ...getPaginationArgs(params),
      orderBy: getOrderByArgs(params),
    }),
    prisma.customer.count({ where: { projectId } }),
  ]);

  return createPaginatedResult(customers, total, params);
}

export async function updateCustomer(
  projectId: string,
  customerId: string,
  input: UpdateCustomerInput
): Promise<Customer> {
  await getCustomerById(projectId, customerId);

  return prisma.customer.update({
    where: { id: customerId },
    data: {
      name: input.name,
      phone: input.phone,
      metadata: input.metadata as Prisma.InputJsonValue,
    },
  });
}

export async function deleteCustomer(projectId: string, customerId: string): Promise<void> {
  await getCustomerById(projectId, customerId);

  await prisma.customer.delete({
    where: { id: customerId },
  });
}
