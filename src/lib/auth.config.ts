import type { NextAuthConfig } from "next-auth";
import { isAdminEmail, isAdminUser } from "@/lib/admin-access";

export const authConfig = {
  pages: {
    signIn: "/",
  },
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const protectedRoutes = ["/book", "/min-side", "/booking", "/admin"];
      const isProtected = protectedRoutes.some((route) =>
        nextUrl.pathname.startsWith(route)
      );

      if (isProtected) return !!auth?.user;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = user.isAdmin ?? isAdminEmail(user.email);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.id) {
          session.user.id = token.id as string;
          try {
            session.user.isAdmin = await isAdminUser(token.id as string);
          } catch {
            session.user.isAdmin =
              Boolean(token.isAdmin) || isAdminEmail(session.user.email);
          }
        } else {
          session.user.isAdmin = isAdminEmail(session.user.email);
        }
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
