"use client";

import {
  selectCurrentUser,
  setCurrentUser,
  UserRoles,
} from "@/store/slices/user.slice";
import { toast } from "@/components/ui/Toast/toast";
import { logout } from "@/utils/api/auth";
import { useAppDispatch, useAppSelector } from "@/utils/hooks/store";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useState } from "react";
import NotificationWidget from "../Notification/NotificationWidget";
import navStyles from "./Navbar.module.scss";

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const isCurrent = usePathname() === href;

  return (
    <Link
      href={href}
      className={navStyles.navbarLink}
      aria-current={isCurrent ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function AuthenticatedUserNavItems() {
  return (
    <>
      <li>
        <NavLink href="/debates">Debates</NavLink>
      </li>
      <li>
        <NavLink href="/my-activity">My Activity</NavLink>
      </li>
      <li>
        <NavLink href="/about">About</NavLink>
      </li>
      <li>
        <NavLink href="/contribute">Contribute</NavLink>
      </li>
      <li>
        <NotificationWidget />
      </li>
    </>
  );
}

function ModeratorNavItems() {
  return (
    <>
      <li>
        <NavLink href="/activity">Activity</NavLink>
      </li>
      <li>
        <NotificationWidget />
      </li>
    </>
  );
}

function UnauthenticatedUserNavItems() {
  return (
    <>
      <li>
        <NavLink href="/debates">Debates</NavLink>
      </li>
      <li>
        <NavLink href="/about">About</NavLink>
      </li>
      <li>
        <NavLink href="/contribute">Contribute</NavLink>
      </li>
    </>
  );
}

function AdminNavItems() {
  return (
    <>
      <li>
        <NotificationWidget />
      </li>
    </>
  );
}

const UNAUTHENTICATED_USER_KEY = "unauthenticatedUser";

const navbarItemsMap = {
  [UserRoles.USER]: <AuthenticatedUserNavItems />,
  [UserRoles.MODERATOR]: <ModeratorNavItems />,
  [UserRoles.ADMIN]: <AdminNavItems />,
  [UNAUTHENTICATED_USER_KEY]: <UnauthenticatedUserNavItems />,
};

function Navbar() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);

  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const openLoginPage = () => router.push("/");

  const logOut = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      dispatch(setCurrentUser(null));
      openLoginPage();
    } catch {
      toast.error("Could not log you out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navbarItemsKey = user?.role ?? UNAUTHENTICATED_USER_KEY;
  return (
    <nav aria-label="Main">
      <ul className={navStyles.navbar}>
        {navbarItemsMap[navbarItemsKey]}
        <li>
          <button
            type="button"
            className={navStyles.navbarLink}
            onClick={() => (user ? void logOut() : openLoginPage())}
            disabled={isLoggingOut}
          >
            {user ? "Log out" : "Log in"}
          </button>
        </li>
      </ul>
    </nav>
  );
}

export default Navbar;
