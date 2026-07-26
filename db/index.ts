import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export default {
  async fetch(request: Request, env: Env) {
    const db = drizzle(env.DB);
  },
};

export function getDb() {
  const { env } = getCloudflareContext();
  return drizzle(env.DB);
}
