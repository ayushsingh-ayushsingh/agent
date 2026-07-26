import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Create handlers that initialize auth on each request
const handler = async (req: Request) => {
  const auth = getAuth(); // Now called at request time, not module load time
  const { GET, POST } = toNextJsHandler(auth);

  if (req.method === "GET") {
    return GET(req);
  }
  return POST(req);
};

export const GET = handler;
export const POST = handler;
