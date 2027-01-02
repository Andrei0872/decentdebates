"use client";

import { PublicUser, UserRoles } from "@decentdebates/shared-types";
import { useEffect } from "react";
import { z } from "zod";
import { hydrateUser, USER_STORAGE_KEY } from "@/store/slices/user.slice";
import { useAppDispatch } from "@/utils/hooks/store";

const storedUserSchema: z.ZodType<PublicUser> = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  role: z.enum(UserRoles),
});

const readStoredUser = (): PublicUser | null => {
  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return stored ? storedUserSchema.parse(JSON.parse(stored)) : null;
  } catch {
    return null;
  }
};

export function AuthHydrator({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(hydrateUser(readStoredUser()));
  }, [dispatch]);

  return children;
}
