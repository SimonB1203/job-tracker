import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { sessions } from '../db/schema.js';

export const SESSION_COOKIE = 'session';

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_DURATION_MS = 30 * DAY_MS;
// Une session utilisée alors qu'il lui reste moins de 15 jours est prolongée de 30 jours
const RENEW_THRESHOLD_MS = 15 * DAY_MS;

// ─── Mots de passe ───────────────────────────────────────────────────────────

export function hashPassword(password: string) {
  return hash(password); // argon2id, paramètres recommandés par défaut
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    // Hash mal formé (ex. ancien utilisateur de dev) : on refuse simplement
    return false;
  }
}

// ─── Sessions ────────────────────────────────────────────────────────────────

// On ne stocke que l'empreinte du jeton : une fuite de la base ne permet pas
// de se faire passer pour un utilisateur.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

// Renvoie la session si le jeton est valide, sinon null
export async function validateSession(token: string) {
  const id = hashToken(token);
  const [session] = await db.select().from(sessions).where(eq(sessions.id, id));
  if (!session) return null;

  const now = Date.now();

  if (session.expiresAt.getTime() <= now) {
    await db.delete(sessions).where(eq(sessions.id, id));
    return null;
  }

  if (session.expiresAt.getTime() - now < RENEW_THRESHOLD_MS) {
    const expiresAt = new Date(now + SESSION_DURATION_MS);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
    return { userId: session.userId, expiresAt, renewed: true };
  }

  return { userId: session.userId, expiresAt: session.expiresAt, renewed: false };
}

export async function invalidateSession(token: string) {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

// httpOnly : inaccessible au JavaScript de la page (protège contre le vol par XSS)
// sameSite lax : pas envoyé par les requêtes POST venant d'autres sites (limite le CSRF)
// secure : uniquement en HTTPS, activé en production
export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  };
}
