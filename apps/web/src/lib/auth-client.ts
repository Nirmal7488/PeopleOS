'use client';

import { createAuthClient } from 'better-auth/react';

const backendUrl =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') || 'http://localhost:3001';

export const authClient = createAuthClient({
  baseURL: `${backendUrl}/api/auth`,
});

export const { useSession, signIn, signUp, signOut } = authClient;
