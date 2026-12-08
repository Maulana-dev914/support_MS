"use client";

import Image from "next/image";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InputWithIcon } from "@/components/ui/input-with-icon";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { INSTITUTIONAL_DOMAIN } from "@/lib/mock/data";

export interface Login1Props {
  heading?: string;
  logoSrc?: string;
  logoAlt?: string;
  buttonText?: string;
  signupText?: string;
  signupHref?: string;
  forgotHref?: string;
  email: string;
  password: string;
  institutionalEmails: string[];
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onGoogleClick: () => void;
  showGoogleButton?: boolean;
  showSignup?: boolean;
  showForgotPassword?: boolean;
  error?: string;
  onErrorDismiss?: () => void;
  isLoading?: boolean;
}

export function Login1({
  heading = "Bem-vindo ao Tec Service",
  logoSrc = "/tec-logo.png",
  logoAlt = "Tec Service",
  buttonText = "Entrar",
  signupText = "Não tem conta?",
  signupHref = "/register",
  forgotHref = "/forgot-password",
  email,
  password,
  institutionalEmails,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onGoogleClick,
  showGoogleButton = true,
  showSignup = true,
  showForgotPassword = true,
  error,
  onErrorDismiss,
  isLoading,
}: Login1Props) {
  return (
    <section className="bg-muted/30 min-h-screen dark:bg-background">
      <div className="flex min-h-screen items-center justify-center p-4 sm:p-6">
        <div className="bg-card flex w-full max-w-[420px] flex-col items-center gap-5 sm:gap-6 rounded-2xl border px-5 py-8 sm:px-8 sm:py-10 shadow-sm">
          <div className="flex flex-col items-center gap-3 text-center">
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={222}
              height={225}
              className="size-20 sm:size-28 object-contain"
              priority
            />
            <h1 className="text-foreground text-xl sm:text-2xl font-bold tracking-tight">
              {heading}
            </h1>
            <p className="text-muted-foreground text-sm">
              Sistema de Gestão de Suporte — Tec Service
            </p>
          </div>

          <form
            className="flex w-full flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-sm font-semibold">
                  E-mail Tec Service
                </Label>
                <InputWithIcon
                  id="email"
                  name="username"
                  type="email"
                  list="institutional-emails"
                  placeholder={`nome${INSTITUTIONAL_DOMAIN}`}
                  required
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  autoComplete="username email"
                  icon={<User className="text-primary size-4" />}
                  className="h-11 rounded-lg"
                />
                <datalist id="institutional-emails">
                  {institutionalEmails.map((addr) => (
                    <option key={addr} value={addr} />
                  ))}
                </datalist>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-semibold">
                    Palavra-passe
                  </Label>
                  {showForgotPassword && <Link
                    href={forgotHref}
                    className="text-primary text-xs font-medium hover:underline"
                  >
                    Esqueci a minha palavra-passe
                  </Link>}
                </div>
                <InputWithIcon
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  autoComplete="current-password"
                  showPasswordToggle
                  className="h-11 rounded-lg"
                />
              </div>

              {error && onErrorDismiss && (
                <DismissibleAlert
                  message={error}
                  onDismiss={onErrorDismiss}
                  variant="info"
                />
              )}

              <div className="flex flex-col gap-3 pt-1">
                <Button type="submit" className="h-11 w-full rounded-lg" disabled={isLoading}>
                  {isLoading ? "A entrar…" : buttonText}
                </Button>
                {showGoogleButton && <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-lg"
                  onClick={onGoogleClick}
                  disabled={isLoading}
                >
                  <FcGoogle className="mr-2 size-5" />
                  Trocar conta Google
                </Button>}
              </div>
            </div>
          </form>

          {showSignup && <p className="text-muted-foreground text-center text-sm">
            {signupText}{" "}
            <Link href={signupHref} className="text-primary font-semibold hover:underline">
              Criar conta
            </Link>
          </p>}
        </div>
      </div>
    </section>
  );
}
