// Crée un compte de démonstration avec des données fictives réalistes,
// pour les captures d'écran du README ou pour montrer l'app.
// Lancer avec : npm run db:seed:demo  (le relancer remet les données à zéro)
import { eq } from 'drizzle-orm';
import { db } from './index.js';
import { applications, companies, notes, users } from './schema.js';
import type { ApplicationStatus } from './schema.js';
import { hashPassword } from '../lib/auth.js';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demopassword';

// Date relative à aujourd'hui au format "2026-12-04" : les relances restent
// "en retard" ou "aujourd'hui" quel que soit le jour où on lance le script
function daysFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Entreprises fictives (domaine .example réservé : aucun vrai site)
const demoCompanies = [
  { name: 'Helvetica Software', location: 'Lausanne', website: 'https://helvetica-software.example' },
  { name: 'Alpine Data', location: 'Sion', website: 'https://alpine-data.example' },
  { name: 'Jura Systems', location: 'Neuchâtel', website: null },
  { name: 'Lémanic Tech', location: 'Genève', website: 'https://lemanic.example' },
  { name: 'Matterhorn Labs', location: 'Berne', website: null },
  { name: 'Rhône Digital', location: 'Martigny', website: null },
  { name: 'Chasseral Informatique', location: 'Bienne', website: 'https://chasseral.example' },
  { name: 'Gotthard Solutions', location: 'Lucerne', website: null },
];

const demoApplications: {
  company: string;
  position: string;
  status: ApplicationStatus;
  appliedAt?: string;
  followUpAt?: string;
  salary?: string;
  notes?: string[];
}[] = [
  { company: 'Matterhorn Labs', position: 'Développeur Frontend React', status: 'wishlist' },
  {
    company: 'Rhône Digital',
    position: 'Développeur Web Junior',
    status: 'wishlist',
    followUpAt: daysFromToday(4),
    notes: ['Annonce ouverte jusqu’à la fin du mois. Adapter la lettre : accent sur React.'],
  },
  {
    company: 'Helvetica Software',
    position: 'Développeur Fullstack Junior',
    status: 'applied',
    appliedAt: daysFromToday(-12),
    followUpAt: daysFromToday(-2),
    salary: '80–90k CHF',
    notes: ['Candidature envoyée via leur site. Contact RH : Mme Rochat.'],
  },
  {
    company: 'Alpine Data',
    position: 'Ingénieur Logiciel Backend (Node.js)',
    status: 'applied',
    appliedAt: daysFromToday(-6),
    followUpAt: daysFromToday(0),
  },
  {
    company: 'Jura Systems',
    position: 'Développeur TypeScript',
    status: 'applied',
    appliedAt: daysFromToday(-2),
    followUpAt: daysFromToday(8),
  },
  {
    company: 'Lémanic Tech',
    position: 'Software Engineer – Plateforme',
    status: 'interview',
    appliedAt: daysFromToday(-20),
    followUpAt: daysFromToday(2),
    salary: '85–95k CHF',
    notes: [
      'Entretien RH : motivation, disponibilité dès le mois prochain. Bon feeling.',
      'Entretien technique prévu : live coding sur une API REST + questions SQL.',
    ],
  },
  {
    company: 'Chasseral Informatique',
    position: 'Développeur Fullstack',
    status: 'offer',
    appliedAt: daysFromToday(-30),
    salary: '86k CHF',
    notes: ['Offre reçue ! Réponse attendue avant vendredi.'],
  },
  {
    company: 'Gotthard Solutions',
    position: 'Développeur Backend Java',
    status: 'rejected',
    appliedAt: daysFromToday(-25),
    notes: ['Refus : ils cherchaient un profil plus senior. Retour constructif sur l’entretien.'],
  },
];

// On repart de zéro : supprimer l'utilisateur supprime aussi ses données (cascade)
await db.delete(users).where(eq(users.email, DEMO_EMAIL));

const [user] = await db
  .insert(users)
  .values({ email: DEMO_EMAIL, passwordHash: await hashPassword(DEMO_PASSWORD), name: 'Camille Martin' })
  .returning();

const insertedCompanies = await db
  .insert(companies)
  .values(demoCompanies.map((company) => ({ ...company, userId: user.id })))
  .returning();
const companyId = (name: string) => insertedCompanies.find((c) => c.name === name)!.id;

const nextOrder: Partial<Record<ApplicationStatus, number>> = {};

for (const { company, notes: applicationNotes = [], ...data } of demoApplications) {
  const sortOrder = nextOrder[data.status] ?? 0;
  nextOrder[data.status] = sortOrder + 1;

  const [application] = await db
    .insert(applications)
    .values({ ...data, userId: user.id, companyId: companyId(company), sortOrder })
    .returning();

  if (applicationNotes.length > 0) {
    await db
      .insert(notes)
      .values(applicationNotes.map((content) => ({ applicationId: application.id, content })));
  }
}

console.log(`Compte de démonstration : ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
console.log(`${demoCompanies.length} entreprises, ${demoApplications.length} candidatures`);

await db.$client.end();
