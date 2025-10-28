const ADMIN_DEFAULT_USER = 'admin';
const ADMIN_DEFAULT_PASS = 'adminpaass';
const ADMIN_SESSION_COOKIE_NAME = 'km_admin_session';
const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours
const ADMIN_SESSION_TTL_MS = ADMIN_SESSION_MAX_AGE_SECONDS * 1000;

const textEncoder = new TextEncoder();

export type AdminSession = {
  username: string;
  issuedAt: number;
};

export type AdminCredentials = {
  username: string;
  password: string;
};

type AdminConfig = AdminCredentials & {
  secret: string;
};

const normalizeEnvValue = (value: string | undefined, fallback: string) => {
  if (!value) return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
};

const resolveAdminConfig = (): AdminConfig => {
  const username = normalizeEnvValue(process.env.ADMIN_USER, ADMIN_DEFAULT_USER);
  const password = normalizeEnvValue(process.env.ADMIN_PASS, ADMIN_DEFAULT_PASS);
  const secret = normalizeEnvValue(process.env.ADMIN_SESSION_SECRET, `${username}:${password}`);

  return { username, password, secret };
};

const bufferToHex = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let result = '';
  for (let index = 0; index < bytes.length; index += 1) {
    result += bytes[index].toString(16).padStart(2, '0');
  }
  return result;
};

const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) {
    return false;
  }

  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }

  return mismatch === 0;
};

const getSubtleCrypto = (): SubtleCrypto => {
  const globalCrypto =
    (typeof globalThis !== 'undefined' && 'crypto' in globalThis
      ? (globalThis as { crypto?: Crypto }).crypto
      : undefined) ?? (typeof crypto !== 'undefined' ? crypto : undefined);

  if (!globalCrypto?.subtle) {
    throw new Error('Web Crypto API is not available in this environment.');
  }

  return globalCrypto.subtle;
};

let cachedSecret: string | null = null;
let cachedKey: CryptoKey | null = null;

const getSigningKey = async () => {
  const { secret } = resolveAdminConfig();

  if (cachedKey && cachedSecret === secret) {
    return cachedKey;
  }

  const subtle = getSubtleCrypto();
  const key = await subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  cachedSecret = secret;
  cachedKey = key;

  return key;
};

const signPayload = async (payload: string) => {
  const subtle = getSubtleCrypto();
  const key = await getSigningKey();
  const signature = await subtle.sign('HMAC', key, textEncoder.encode(payload));
  return bufferToHex(signature);
};

export const adminAuthConfig = {
  cookieName: ADMIN_SESSION_COOKIE_NAME,
  sessionMaxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  defaultUser: ADMIN_DEFAULT_USER,
  defaultPassword: ADMIN_DEFAULT_PASS,
};

export const getAdminCredentials = (): AdminCredentials => {
  const { username, password } = resolveAdminConfig();
  return { username, password };
};

export const validateAdminCredentials = (username: string, password: string) => {
  const { username: expectedUsername, password: expectedPassword } = resolveAdminConfig();
  return safeEqual(username, expectedUsername) && safeEqual(password, expectedPassword);
};

export const createAdminSessionToken = async (username: string) => {
  const payload: AdminSession = {
    username,
    issuedAt: Date.now(),
  };
  const payloadString = JSON.stringify(payload);
  const signature = await signPayload(payloadString);
  return `${encodeURIComponent(payloadString)}.${signature}`;
};

export const verifyAdminSessionToken = async (
  token: string | undefined | null,
): Promise<AdminSession | null> => {
  if (!token) return null;

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) {
    return null;
  }

  let payloadString: string;
  try {
    payloadString = decodeURIComponent(encodedPayload);
  } catch (error) {
    return null;
  }

  const expectedSignature = await signPayload(payloadString);
  if (!safeEqual(expectedSignature, signature)) {
    return null;
  }

  let payload: AdminSession;
  try {
    payload = JSON.parse(payloadString) as AdminSession;
  } catch (error) {
    return null;
  }

  if (typeof payload.username !== 'string' || typeof payload.issuedAt !== 'number') {
    return null;
  }

  if (Date.now() - payload.issuedAt > ADMIN_SESSION_TTL_MS) {
    return null;
  }

  return payload;
};
