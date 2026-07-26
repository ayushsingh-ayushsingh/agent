"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  signInWithGithub,
  signInWithGoogle,
  useSession,
} from "@/lib/auth-client";
import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const AuthPage = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { data, isPending } = useSession();

  useEffect(() => {
    setIsLoading(true);
    if (data?.session) {
      router.replace("/dashboard");
    }
    setIsLoading(false);
  }, [data, router]);

  return (
    <div className="h-screen w-full items-center flex justify-center">
      {isLoading || isPending ? (
        <span>
          <Loader2Icon className="animate-spin" />
        </span>
      ) : (
        <Card className="flex flex-col gap-2 p-2 scale-150">
          <Button
            size={"xl"}
            onClick={async () => {
              setIsLoading(true);
              await signInWithGoogle();
              setIsLoading(false);
            }}
          >
            Login with Google
          </Button>
          <Button
            size={"xl"}
            onClick={async () => {
              setIsLoading(true);
              await signInWithGithub();
              setIsLoading(false);
            }}
          >
            Login with Github
          </Button>
        </Card>
      )}
    </div>
  );
};

export default AuthPage;
