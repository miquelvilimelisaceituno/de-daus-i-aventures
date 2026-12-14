# De Daus i Aventures

Aplicació web per portar una campanya de *Dungeons & Dragons*: el màster hi organitza la història i els jugadors la consulten. Neix d'una campanya real, **«El final infinit»**, que ve carregada com a exemple.

Projecte final del curs de Frontend d'IT Academy.

- **App:** [de-daus-i-aventures.vercel.app](https://de-daus-i-aventures.vercel.app)
- **API:** [dda-api-i5cj.onrender.com/api/health](https://dda-api-i5cj.onrender.com/api/health)

> L'API és al pla gratuït de Render: si fa estona que ningú no l'ha feta servir, la primera petició pot trigar entre 30 i 60 segons.

---

## Què fa

Cada campanya té un **màster**, que la crea i la gestiona, i **jugadors**, que s'hi uneixen amb un codi d'invitació. El màster decideix què és secret i què es revela: un jugador no veu mai un element secret, i per a ell és com si no existís.

| Secció | Què hi ha |
|---|---|
| **Campanyes** | Crear una campanya, unir-se amb un codi, gestionar els membres, les invitacions i la imatge de la campanya, i arxivar-la quan s'acaba. |
| **Compendi** | Els PNJ, les localitzacions i les faccions de la campanya, amb cerca (sense tenir en compte accents ni majúscules), filtre per tipus, secrets i arxivar. Cada fitxa mostra on surt l'element al diari. |
| **Diari** | Les sessions de joc en ordre i, dins de cada sessió, els encontres (combat, social, exploració o descobriment) amb el lloc i els participants. Els encontres es poden planificar, reordenar i moure d'una sessió a una altra. |
| **Calendari** | Les sessions al calendari, amb filtres per estat. El màster crea una sessió clicant un dia i la mou arrossegant-la. |
| **Mapa** | La imatge del mapa de la campanya amb un pin per a cada lloc, el camí que ha recorregut el grup i filtres. El màster crea, col·loca i mou els llocs directament al mapa. |
| **Estadístiques** | Gràfiques de sessions per estat, encontres per tipus i per sessió i els llocs més visitats, per a un interval de sessions. |
| **Idees (IA)** | Només el màster: Claude proposa tres idees per a la propera sessió a partir del que ha passat a la campanya. |

L'app està pensada primer per al mòbil i s'adapta a tauleta i escriptori. Es pot fer servir amb el teclat (per exemple, el mapa té una alternativa amb formulari) i respecta `prefers-reduced-motion`.

---

## Tecnologies

| Part | Tecnologies |
|---|---|
| **Frontend** | Angular 22, SCSS, FullCalendar 7 (calendari), Leaflet 1.9 (mapa), Chart.js 4 (gràfiques), Lucide (icones) |
| **Backend** | Node.js 24, Express 5, TypeScript, Zod (validació), Prisma 7 |
| **Base de dades** | PostgreSQL a [Neon](https://neon.tech) |
| **Autenticació** | Firebase Authentication (el frontend inicia la sessió i el backend verifica el token amb Firebase Admin) |
| **IA** | API de Claude (Anthropic), cridada només des del backend |
| **Tests** | Jest i Supertest (backend), Vitest (frontend), Gherkin amb jest-cucumber (`features/`) |
| **Desplegament** | Vercel (frontend), Render (backend), GitHub Actions (CI) |

### Arquitectura del backend

El backend està organitzat per capes:

```
rutes → middlewares (auth, membre) → controladors (esquemes Zod i vistes) → serveis (regles de negoci) → repositoris (Prisma)
```

- Les **vistes** decideixen quins camps del JSON veu cada rol, perquè un jugador no rebi mai dades secretes.
- Els **serveis** no saben res d'Express ni de Prisma: reben dades i llancen errors HTTP.
- La base de dades també protegeix la integritat: claus foranes compostes per campanya i restriccions `CHECK`.

---

## Estructura del repositori

```
.
├── backend/              API REST (Express + Prisma)
│   ├── prisma/           Esquema, migracions i dades de la campanya d'exemple
│   ├── src/              Rutes, controladors, serveis, repositoris…
│   └── tests/            Tests d'integració i passos dels escenaris Gherkin
├── frontend/             App Angular
│   ├── public/           Imatges, logo i icones
│   └── src/app/          Una carpeta per secció (compendium, diary, map…)
├── features/             Escenaris Gherkin (.feature) de les històries d'usuari
└── .github/workflows/    CI
```

---

## Executar-ho en local

### Requisits

- Node.js 24
- Una base de dades PostgreSQL (per exemple, un projecte gratuït de Neon) per al desenvolupament i una altra per als tests
- Un projecte de Firebase amb l'autenticació per correu i contrasenya activada
- *Opcional:* una clau de l'API d'Anthropic per a les idees de la IA

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # i omple les variables (vegeu més avall)
npm run db:migrate        # crea les taules
npm run dev               # API a http://localhost:3000/api
```

Variables de `backend/.env` (`.env.example` les explica totes):

| Variable | Per a què |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | Connexió a PostgreSQL (la *pooled* per a l'app i la directa per a les migracions) |
| `CORS_ORIGINS` | Orígens que poden cridar l'API (`http://localhost:4200` en local) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Compte de servei de Firebase Admin, per verificar els tokens |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Idees de la IA. Sense clau, la resta de l'app funciona i aquesta secció respon que no està disponible |

### 2. Frontend

```bash
cd frontend
npm install
npm start                 # app a http://localhost:4200
```

En desenvolupament, el frontend crida l'API de `http://localhost:3000/api` (`src/environments/environment.development.ts`). Si fas servir un altre projecte de Firebase, canvia-hi també la configuració.

### 3. Dades d'exemple (opcional)

`npm run db:seed` carrega la campanya «El final infinit» (compendi, imatges, sessions i encontres) **a través de l'API**, amb el compte del màster, de manera que passa per les mateixes validacions que l'app. Cal que l'API estigui en marxa i que el màster hagi entrat a l'app almenys un cop. Les variables necessàries (`SEED_*` i `FIREBASE_WEB_API_KEY`) són a `.env.example` i a la capçalera de `prisma/seed.ts`.

---

## Tests

```bash
# Backend: fa servir la base de dades de backend/.env.test (hi aplica les migracions abans de començar)
cd backend
npm test
npm run test:coverage

# Frontend
cd frontend
npm test
npm run test:coverage
```

- Als tests del backend no es crida ni Firebase ni Claude: amb `NODE_ENV=test`, un token `test:<uid>` identifica l'usuari, i el client de Claude se substitueix per un doble.
- Els escenaris de `features/` (Gherkin) s'executen amb jest-cucumber dins dels tests del backend.

### Integració contínua

A cada *pull request* i a cada *push* a `develop` i `main`, GitHub Actions executa:

- **Backend:** comprovació de tipus i tests amb cobertura
- **Frontend:** tests amb cobertura i *build* de producció

Si la cobertura baixa dels mínims configurats, la CI falla. El resum de la cobertura surt a la pàgina de cada execució, i l'informe HTML es pot descarregar.

---

## Desplegament

- **`develop`** és la branca d'integració: cada funcionalitat entra amb una *pull request* des de la seva branca.
- **`main`** és producció: Vercel desplega el frontend i Render desplega el backend i aplica les migracions pendents.

---

## Autor

Miquel Vilimelis Aceituno, projecte final d'IT Academy (2026).
