const { randomUUID, scryptSync } = require("node:crypto");
const Database = require("better-sqlite3");

const username = "cuki";
const password = "cuki2910";
const now = Date.now();
const salt = randomUUID();
const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
const db = new Database("sqlite.db");

db.prepare("insert into roles (id, name, description) values (?, ?, ?) on conflict(id) do update set name = excluded.name").run("student", "Student", "Learner account");
db.prepare(`insert into users (id, name, email, email_verified, image, password_hash, role_id, created_at, updated_at)
  values (@id, @name, @email, @emailVerified, @image, @passwordHash, @roleId, @createdAt, @updatedAt)
  on conflict(email) do update set name = excluded.name, password_hash = excluded.password_hash, role_id = excluded.role_id, updated_at = excluded.updated_at`).run({
  id: `user_${username}`,
  name: "Cuki",
  email: username,
  emailVerified: now,
  image: null,
  passwordHash: hash,
  roleId: "student",
  createdAt: now,
  updatedAt: now,
});
console.log(`Test account ready: ${username}/${password}`);
