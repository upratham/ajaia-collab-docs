import { sql } from "drizzle-orm";
import { check, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

const timestamp = (name: string) => text(name).notNull().default(sql`CURRENT_TIMESTAMP`);

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at"),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id),
  title: text("title").notNull().default("Untitled document"),
  contentHtml: text("content_html").notNull().default(""),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
}, (table) => [
  check("valid_title", sql`${table.title} = trim(${table.title}) and length(${table.title}) between 1 and 200`),
]);

export const shares = sqliteTable("document_shares", {
  documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  role: text("role", { enum: ["editor", "viewer"] }).notNull(),
  createdAt: timestamp("created_at"),
}, (table) => [
  primaryKey({ columns: [table.documentId, table.userId] }),
  check("valid_role", sql`${table.role} in ('editor', 'viewer')`),
]);
