'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import {
  adminAuthConfig,
  createAdminSessionToken,
  getAdminCredentials,
  validateAdminCredentials,
} from '@/utils/auth/admin-auth';

export type LoginState = {
  error?: string;
};

type AttemptRecord = {
  timestamps: number[];
  blockedUntil?: number;
};

const ATTEMPT_WINDOW_MS = 60_000; // 1 minute
const MAX_ATTEMPTS_IN_WINDOW = 5;
const BLOCK_DURATION_MS = 30_000; // 30 seconds
const MIN_INTERVAL_MS = 500;

const attempts = new Map<string, AttemptRecord>();

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getClientIdentifier = async () => {
  const headerList = await headers();
  const forwardedFor = headerList.get('x-forwarded-for');
  if (forwardedFor) {
    const [firstIp] = forwardedFor.split(',');
    if (firstIp?.trim()) {
      return firstIp.trim();
    }
  }

  const realIp =
    headerList.get('x-real-ip') ??
    headerList.get('cf-connecting-ip') ??
    headerList.get('fastly-client-ip') ??
    headerList.get('true-client-ip');

  if (realIp?.trim()) {
    return realIp.trim();
  }

  const userAgent = headerList.get('user-agent');
  if (userAgent?.trim()) {
    return userAgent.trim();
  }

  return 'anonymous';
};

const enforceRateLimit = async (identifier: string) => {
  const now = Date.now();
  const record = attempts.get(identifier) ?? { timestamps: [] };

  if (record.blockedUntil && now < record.blockedUntil) {
    const wait = Math.min(record.blockedUntil - now, BLOCK_DURATION_MS);
    await delay(wait);
    throw new Error('Too many login attempts. Please wait before trying again.');
  }

  record.timestamps = record.timestamps.filter((timestamp) => now - timestamp < ATTEMPT_WINDOW_MS);

  if (record.timestamps.length > 0) {
    const timeSinceLastAttempt = now - record.timestamps[record.timestamps.length - 1];
    if (timeSinceLastAttempt < MIN_INTERVAL_MS) {
      await delay(MIN_INTERVAL_MS - timeSinceLastAttempt);
    }
  }

  record.timestamps.push(now);

  if (record.timestamps.length > MAX_ATTEMPTS_IN_WINDOW) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
    attempts.set(identifier, record);
    throw new Error('Too many login attempts. Please wait before trying again.');
  }

  attempts.set(identifier, record);
};

export const loginAction = async (_state: LoginState, formData: FormData): Promise<LoginState> => {
  const identifier = await getClientIdentifier();

  try {
    await enforceRateLimit(identifier);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : 'Too many login attempts. Please wait before trying again.',
    };
  }

  const username = `${formData.get('username') ?? ''}`.trim();
  const password = `${formData.get('password') ?? ''}`;

  if (!username || !password) {
    return { error: 'Username and password are required.' };
  }

  if (!validateAdminCredentials(username, password)) {
    return { error: 'Invalid username or password.' };
  }

  const { username: canonicalUsername } = getAdminCredentials();
  const token = await createAdminSessionToken(canonicalUsername);

  const cookieStore = await cookies();
  cookieStore.set({
    name: adminAuthConfig.cookieName,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: adminAuthConfig.sessionMaxAge,
  });

  attempts.delete(identifier);

  redirect('/admin');
};
