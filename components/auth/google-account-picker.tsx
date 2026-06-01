"use client";

import { FcGoogle } from "react-icons/fc";
import { Mail } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/components/providers/auth-provider";
import { roleLabels } from "@/lib/mock/data";
import { roleBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

interface GoogleAccountPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (email: string) => void;
}

export function GoogleAccountPicker({
  open,
  onOpenChange,
  onSelect,
}: GoogleAccountPickerProps) {
  const { users } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-sky-200 bg-background sm:max-w-md dark:border-sky-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sky-800 dark:text-sky-100">
            <FcGoogle className="size-6" />
            Escolha a sua conta
          </DialogTitle>
          <DialogDescription>
            Seleccione o e-mail institucional UniRovuma para continuar.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {users.map((u) => {
            const initials = u.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <li key={u.id}>
                <button
                  type="button"
                  className="hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/50 flex w-full items-center gap-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-left transition-colors dark:border-sky-900"
                  onClick={() => {
                    onSelect(u.email);
                    onOpenChange(false);
                  }}
                >
                  <Avatar className="size-10 border border-sky-200 bg-sky-100 dark:border-sky-700">
                    <AvatarFallback className="bg-sky-200 text-sky-900 text-sm font-semibold dark:bg-sky-800 dark:text-sky-50">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{u.name}</p>
                    <p className="text-muted-foreground truncate text-xs">{u.email}</p>
                    <span
                      className={cn(
                        "mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        roleBadgeClass[u.role]
                      )}
                    >
                      {roleLabels[u.role]}
                    </span>
                  </div>
                  <Mail className="text-sky-500 size-4 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-muted-foreground text-center text-xs">
          Contas registadas no sistema SGS
        </p>
      </DialogContent>
    </Dialog>
  );
}
