"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface InputWithIconProps extends React.ComponentProps<"input"> {
  icon?: React.ReactNode;
  showPasswordToggle?: boolean;
}

export const InputWithIcon = React.forwardRef<HTMLInputElement, InputWithIconProps>(
  function InputWithIcon(
    { icon, showPasswordToggle, className, type, ...props },
    ref
  ) {
    const [show, setShow] = React.useState(false);
    const isPassword = type === "password" || showPasswordToggle;
    const inputType = isPassword && show ? "text" : type;

    return (
      <div className="relative">
        {icon && (
          <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2">
            {icon}
          </span>
        )}
        <Input
          ref={ref}
          type={inputType}
          className={cn(icon && "pl-10", isPassword && "pr-10", className)}
          {...props}
        />
        {isPassword && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground absolute top-1/2 right-1 z-10 -translate-y-1/2"
            onClick={() => setShow((v) => !v)}
            tabIndex={-1}
            aria-label={show ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        )}
      </div>
    );
  }
);
