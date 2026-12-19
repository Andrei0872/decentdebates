import { cookies } from "next/headers";
import { DebatesClient } from "./DebatesClient";
import { Debate } from "@/store/slices/debates.slice";
import { serverEnv } from "@/env.server";

export default async function DebatesPage() {
  const cookieStore = await cookies();
  let debates: Debate[] = [];

  try {
    const res = await fetch(`${serverEnv.API_INTERNAL_URL}/debates`, {
      headers: { cookie: cookieStore.toString() },
      cache: "no-store",
    });
    const json = await res.json();
    debates = json.data ?? [];
  } catch {
    debates = [];
  }

  return <DebatesClient debates={debates} />;
}
