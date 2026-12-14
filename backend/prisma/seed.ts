import { config } from 'dotenv';
import { carregaCampanya, type ApiClient } from './data/final-infinit/carrega';
import { DADES } from './data/final-infinit';

config({ path: '.env', quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable d'entorn ${name}`);
  return value;
}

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