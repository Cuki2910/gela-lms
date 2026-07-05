import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";
import { drizzle } from "drizzle-orm/libsql";

import * as users from "./schema/users";
import * as roles from "./schema/roles";
import * as passwordResets from "./schema/password_resets";
import * as quizzes from "./schema/quizzes";
import * as courses from "./schema/courses";
import * as lessons from "./schema/lessons";
import * as files from "./schema/files";
import * as assignments from "./schema/assignments";
import * as gradebook from "./schema/gradebook";
import * as calendar from "./schema/calendar";
import * as messages from "./schema/messages";
import * as notifications from "./schema/notifications";
import * as parent_child from "./schema/parent_child";
import * as relations from "./schema/relations";

loadEnvConfig(process.cwd());

export const schema = {
  ...users,
  ...roles,
  ...passwordResets,
  ...quizzes,
  ...courses,
  ...lessons,
  ...files,
  ...assignments,
  ...gradebook,
  ...calendar,
  ...messages,
  ...notifications,
  ...parent_child,
  ...relations,
};

const client = createClient({
  url: process.env.DATABASE_URL!,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
