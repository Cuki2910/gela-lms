import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";

import * as users from "./schema/users";
import * as roles from "./schema/roles";
import * as quizzes from "./schema/quizzes";

export const schema = {
  ...users,
  ...roles,
  ...quizzes,
};

const sqlite = new Database("sqlite.db");
export const db = drizzle(sqlite, { schema });

