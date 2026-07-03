import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";

import * as users from "./schema/users";
import * as roles from "./schema/roles";
import * as quizzes from "./schema/quizzes";
import * as courses from "./schema/courses";
import * as lessons from "./schema/lessons";
import * as files from "./schema/files";
import * as assignments from "./schema/assignments";

export const schema = {
  ...users,
  ...roles,
  ...quizzes,
  ...courses,
  ...lessons,
  ...files,
  ...assignments,
};

const sqlite = new Database("sqlite.db");
export const db = drizzle(sqlite, { schema });

