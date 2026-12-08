"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Login1 } from "@/components/ui/login-1";
import { GoogleAccountPicker } from "@/components/auth/google-account-picker";
import { useAuth } from "@/components/providers/auth-provider";
import { getPostLoginPath } from "@/lib/mock/data";

export function LoginScreen() {
  const router = useRouter();
  const { user, isLoading, login, institutionalEmails, isApiMode } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleOpen, setGoogleOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getPostLoginPath(user));
    }
  }, [user, isLoading, router]);

  function handleGoogleSelect(selectedEmail: string) {
    setEmail(selectedEmail);
    setError("");
    const el = document.getElementById("password") as HTMLInputElement | null;
    el?.focus();
  }

  async function handleSubmit() {
    setLoading(true);
    setError("");
    if (!email.trim()) {
      setError("Seleccione ou introduza o e-mail institucional associado à sua conta.");
      setLoading(false);
      return;
    }
    const result = await login(email, password);
    if (!result.ok) setError(result.error ?? "Erro ao entrar.");
    setLoading(false);
  }

  return (
    <>
      <Login1
        logoSrc={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/support-ms-mark.svg`}
        email={email}
        password={password}
        institutionalEmails={institutionalEmails}
        showGoogleButton={!isApiMode}
        showSignup={!isApiMode}
        showForgotPassword={true}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onSubmit={handleSubmit}
        onGoogleClick={() => setGoogleOpen(true)}
        error={error}
        onErrorDismiss={() => setError("")}
        isLoading={loading}
      />
      {!isApiMode && <GoogleAccountPicker
        open={googleOpen}
        onOpenChange={setGoogleOpen}
        onSelect={handleGoogleSelect}
      />}
    </>
  );
}
