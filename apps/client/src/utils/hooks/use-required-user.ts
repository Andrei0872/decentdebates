import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { selectCurrentUser, selectIsHydrated } from "@/store/slices/user.slice";
import { useAppSelector } from "./store";

export function useRequiredUser() {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const isHydrated = useAppSelector(selectIsHydrated);

  useEffect(() => {
    if (isHydrated && !user) {
      router.push("/");
    }
  }, [isHydrated, router, user]);

  return user;
}
