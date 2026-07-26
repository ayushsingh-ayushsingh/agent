"use client";

import * as React from "react";
import { LaptopIcon, Moon, MoonIcon, Sun, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ModeToggle() {
  const { setTheme, theme } = useTheme();

  if (theme === undefined) {
    setTheme("system");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="secondary" className="w-full">
            <span className="sr-only">Toggle theme</span>
            <span className="flex gap-3 items-center capitalize">
              {theme}
              {theme === "system" ? (
                <LaptopIcon />
              ) : theme === "dark" ? (
                <MoonIcon />
              ) : (
                <SunIcon />
              )}
            </span>
          </Button>
        }
      ></DropdownMenuTrigger>
      <DropdownMenuContent align="center">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
