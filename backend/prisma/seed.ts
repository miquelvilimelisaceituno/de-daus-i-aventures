/**
 * Script de dades reals d'«El final infinit» (substitueix el seed de prova).
 * Carrega la campanya a través de l'API amb el compte del màster: vegeu data/final-infinit/carrega.ts.
 *
 *   npm run db:seed
 *
 * Variables d'entorn (al .env del backend o a la mateixa ordre):
 *   SEED_API_URL          http://localhost:3000/api (dda-dev) o https://dda-api-i5cj.onrender.com/api
 *   SEED_IMAGE_BASE_URL   http://localhost:4200 o https://de-daus-i-aventures.vercel.app
 *   SEED_MASTER_UID       uid de Firebase del màster (ha d'haver entrat a l'app d'aquell entorn)
 *   FIREBASE_WEB_API_KEY  la apiKey pública de Firebase (la del frontend)
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY  (les del backend)
 * Només per provar en local amb el backend en mode test: SEED_ID_TOKEN=test:<uid> (D21).
 */
import { config } from 'dotenv';
import { carregaCampanya, type ApiClient } from './data/final-infinit/carrega';
import { DADES } from './data/final-infinit';

config({ path: '.env', quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable d'entorn ${name}`);
  return value;
}

/**
 * Token del màster sense demanar-ne la contrasenya: firebase-admin crea un token
 * personalitzat per al seu uid i Firebase el canvia per un token d'identitat (1 h).
 */
async function masterIdToken(): Promise<string> {
  if (process.env.SEED_ID_TOKEN) return process.env.SEED_ID_TOKEN;

  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const app = initializeApp({
    credential: cert({
      projectId: required('FIREBASE_PROJECT_ID'),
      clientEmail: required('FIREBASE_CLIENT_EMAIL'),
      privateKey: required('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n'),
    }),
  });
  const customToken = await getAuth(app).createCustomToken(required('SEED_MASTER_UID'));

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${required('FIREBASE_WEB_API_KEY')}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    },
  );
  if (!res.ok) throw new Error(`Firebase no ha donat el token (${res.status}): ${await res.text()}`);
  return ((await res.json()) as { idToken: string }).idToken;
}

/** Client de l'API amb fetch. Render (pla gratuït) pot trigar fins a un minut a despertar-se. */
function fetchClient(apiUrl: string, token: string): ApiClient {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${apiUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${await res.text()}`);
    return (res.status === 204 ? undefined : await res.json()) as T;
  }
  return {
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body ?? {}),
    patch: (path, body) => call('PATCH', path, body),
  };
}

async function main() {
  const apiUrl = required('SEED_API_URL');
  const imageBaseUrl = required('SEED_IMAGE_BASE_URL');
  const api = fetchClient(apiUrl, await masterIdToken());

  // El màster ha de tenir perfil en aquesta API (taula users, D44).
  const me = await api.get<{ name: string }>('/me').catch(() => {
    throw new Error("El màster no té perfil en aquesta API: entra primer a l'app d'aquest entorn amb el seu compte");
  });
  console.log(`API: ${apiUrl} · màster: ${me.name}`);

  const { creats, inviteCode, campaignId } = await carregaCampanya(api, DADES, {
    imageBaseUrl,
    log: (m) => console.log(m),
  });
  console.log(
    `Fet: ${creats.entitats} entitats, ${creats.sessions} sessions i ${creats.encontres} encontres nous.`,
  );
  console.log(`Campanya ${campaignId} · codi d'invitació: ${inviteCode}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});