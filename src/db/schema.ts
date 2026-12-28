import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgTable, real, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { LiveRows, LogEntry, ProgramDay } from "@/lib/program";

const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts("created_at").notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  role: text("role", { enum: ["trainer", "client"] }).notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const trainers = pgTable("trainers", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name").notNull().default(""),
  city: text("city").notNull().default(""),
  bio: text("bio").notNull().default(""),
  /** Codice che il cliente usa per trovare il suo trainer. */
  code: text("code").notNull().unique(),
  /** Vero se il trainer ha scelto di comparire nella ricerca pubblica. */
  listed: boolean("listed").notNull().default(false),
  trialEndsAt: ts("trial_ends_at").notNull(),
  plan: text("plan", { enum: ["starter", "pro"] }),
  subscriptionStatus: text("subscription_status"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  currentPeriodEnd: ts("current_period_end"),
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
});

/** Solo l'hash del token: chi legge il database non può impersonare nessuno. */
export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: ts("reset_at").notNull(),
});

const trainerId = () => uuid("trainer_id").notNull().references(() => trainers.userId, { onDelete: "cascade" });

export const clients = pgTable("clients", {
  id: id(),
  trainerId: trainerId(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  goal: text("goal").notNull().default(""),
  level: text("level", { enum: ["principiante", "intermedio", "avanzato"] }).notNull().default("principiante"),
  limitations: text("limitations").notNull().default(""),
  notes: text("notes").notNull().default(""),
  birthDate: date("birth_date"),
  heightCm: integer("height_cm"),
  weeklyDays: integer("weekly_days"),
  requestMessage: text("request_message").notNull().default(""),
  /** pending e rejected nascono solo dalle richieste dei clienti: il trainer non vede il profilo finché non accetta. */
  link: text("link", { enum: ["active", "pending", "rejected"] }).notNull().default("active"),
  archived: boolean("archived").notNull().default(false),
  inviteTokenHash: text("invite_token_hash").unique(),
  inviteExpiresAt: ts("invite_expires_at"),
  healthConsentAt: ts("health_consent_at"),
  createdAt: createdAt(),
}, (t) => [index("clients_trainer_idx").on(t.trainerId), index("clients_user_idx").on(t.userId),
  uniqueIndex("clients_one_request").on(t.userId).where(sql`link <> 'active'`)]);

export const exercises = pgTable("exercises", {
  id: id(),
  trainerId: trainerId(),
  name: text("name").notNull(),
  muscle: text("muscle").notNull(),
  equipment: text("equipment").notNull(),
  videoUrl: text("video_url").notNull().default(""),
}, (t) => [index("exercises_trainer_idx").on(t.trainerId)]);

/** clientId nullo = modello riutilizzabile. */
export const programs = pgTable("programs", {
  id: id(),
  trainerId: trainerId(),
  clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  notes: text("notes").notNull().default(""),
  days: jsonb("days").$type<ProgramDay[]>().notNull(),
  archived: boolean("archived").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("programs_trainer_idx").on(t.trainerId), index("programs_client_idx").on(t.clientId)]);

/** Fotografia dell'allenamento svolto: resta corretta anche se la scheda cambia. */
export const workoutLogs = pgTable("workout_logs", {
  id: id(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  programId: uuid("program_id").references(() => programs.id, { onDelete: "set null" }),
  dayId: text("day_id").notNull(),
  title: text("title").notNull(),
  performedAt: ts("performed_at").notNull().defaultNow(),
  effort: integer("effort"),
  notes: text("notes").notNull().default(""),
  entries: jsonb("entries").$type<LogEntry[]>().notNull(),
}, (t) => [index("logs_client_idx").on(t.clientId, t.performedAt)]);

export const measurements = pgTable("measurements", {
  id: id(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  weightKg: real("weight_kg").notNull(),
  bodyFat: real("body_fat"),
  waistCm: real("waist_cm"),
}, (t) => [index("measurements_client_idx").on(t.clientId, t.date)]);

export const appointments = pgTable("appointments", {
  id: id(),
  trainerId: trainerId(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  startsAt: ts("starts_at").notNull(),
  durationMin: integer("duration_min").notNull(),
  location: text("location").notNull().default(""),
  status: text("status", { enum: ["scheduled", "completed", "cancelled"] }).notNull().default("scheduled"),
}, (t) => [index("appointments_trainer_idx").on(t.trainerId, t.startsAt), index("appointments_client_idx").on(t.clientId)]);

export const payments = pgTable("payments", {
  id: id(),
  trainerId: trainerId(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  dueDate: date("due_date").notNull(),
  paidOn: date("paid_on"),
}, (t) => [index("payments_trainer_idx").on(t.trainerId, t.dueDate), index("payments_client_idx").on(t.clientId)]);

export const aiGenerations = pgTable("ai_generations", {
  id: id(),
  trainerId: trainerId(),
  createdAt: createdAt(),
}, (t) => [index("ai_trainer_idx").on(t.trainerId, t.createdAt)]);

/** Una conversazione per cliente. L'id arriva da chi scrive: un nuovo tentativo non duplica il messaggio. */
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  sender: text("sender", { enum: ["trainer", "client"] }).notNull(),
  body: text("body").notNull(),
  createdAt: ts("created_at").notNull(),
  readAt: ts("read_at"),
}, (t) => [index("messages_client_idx").on(t.clientId, t.createdAt)]);

/** L'allenamento in corso, una riga per cliente. Sparisce quando viene salvato. */
export const liveWorkouts = pgTable("live_workouts", {
  clientId: uuid("client_id").primaryKey().references(() => clients.id, { onDelete: "cascade" }),
  programId: uuid("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
  dayId: text("day_id").notNull(),
  title: text("title").notNull(),
  exercises: jsonb("exercises").$type<{ id: string; name: string }[]>().notNull(),
  rows: jsonb("rows").$type<LiveRows>().notNull(),
  startedAt: ts("started_at").notNull(),
  updatedAt: ts("updated_at").notNull(),
});
