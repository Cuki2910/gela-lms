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
import * as calendar from "./schema/calendar";
import * as messages from "./schema/messages";
import * as notifications from "./schema/notifications";
import * as parent_child from "./schema/parent_child";
import * as audit from "./schema/audit";
import * as relations from "./schema/relations";

import * as attendance from './schema/attendance';
import * as emailVerifications from './schema/email_verifications';
import * as userImports from './schema/user_imports';
import * as cohorts from './schema/cohorts';
import * as operations from './schema/operations';
import * as announcements from './schema/announcements';
import * as timetableImports from './schema/timetable_imports';
import * as coreImports from './schema/core_imports';
import * as resources from './schema/resources';
import * as calendarReminders from './schema/calendar_reminders';
import * as apiRateLimits from './schema/api_rate_limits';
import * as academicCatalog from './schema/academic_catalog';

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
  ...calendar,
  ...messages,
  ...notifications,
  ...parent_child,
  ...audit,
  ...relations,
  ...attendance,
  ...emailVerifications,
  ...userImports,
  ...cohorts,
  ...operations,
  ...announcements,
  ...timetableImports,
  ...coreImports,
  ...resources,
  ...calendarReminders,
  ...apiRateLimits,
  ...academicCatalog,
};

const client = createClient({
  url: process.env.DATABASE_URL!,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
