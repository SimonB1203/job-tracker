import { pgTable, pgEnum, serial, text, integer, date, timestamp, index } from 'drizzle-orm/pg-core';

export const applicationStatus = pgEnum('application_status', [
  'wishlist',  // À postuler
  'applied',   // Envoyée
  'interview', // Entretien
  'offer',     // Offre
  'rejected',  // Refus
]);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const companies = pgTable(
  'companies',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    website: text('website'),
    location: text('location'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('companies_user_name_idx').on(table.userId, table.name),
  ],
);

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    companyId: integer('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    position: text('position').notNull(),
    jobUrl: text('job_url'),
    status: applicationStatus('status').notNull().default('wishlist'),
    salary: text('salary'),
    appliedAt: date('applied_at'),
    followUpAt: date('follow_up_at'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('applications_user_status_order_idx').on(table.userId, table.status, table.sortOrder),
  ],
);

export const notes = pgTable('notes', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id')
    .notNull()
    .references(() => applications.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;
export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;
export type Note = typeof notes.$inferSelect;
export type ApplicationStatus = (typeof applicationStatus.enumValues)[number];