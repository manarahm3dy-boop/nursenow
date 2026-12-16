import { cookies } from "next/headers";
import type { Lang } from "./translations";

export async function getServerLang(): Promise<Lang> {
  try {
    const cookieStore = await cookies();
    const val = cookieStore.get("nn_lang")?.value;
    if (val === "en") return "en";
    return "ar";
  } catch {
    return "ar";
  }
}
