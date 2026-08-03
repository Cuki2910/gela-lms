import type { DefaultSession } from "next-auth";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    roleId?: string | null;
    sessionVersion?: number | null;
  }

  interface Session {
    user: {
      id: string;
      roleId: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    roleId?: string | null;
    sessionVersion?: number;
  }
}
