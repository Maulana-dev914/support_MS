"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { apiRequest, isApiModeEnabled } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InputWithIcon } from "@/components/ui/input-with-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ResetPasswordScreen() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") ?? "";
    setToken(value);
    if (value) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 12) {
      setError("A palavra-passe deve ter pelo menos 12 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As palavras-passe não coincidem.");
      return;
    }
    setLoading(true);
    try {
      await apiRequest("/api/v1/auth/password-reset/confirm", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setSuccess(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível redefinir a palavra-passe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-muted flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md border-primary/20">
        <CardHeader className="items-center text-center">
          <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/support-ms-mark.svg`} alt="Support_MS" referrerPolicy="no-referrer" width={222} height={225} className="mx-auto mb-2 size-24 object-contain" />
          <CardTitle className="text-primary">Definir nova palavra-passe</CardTitle>
          <CardDescription>O link de recuperação é válido por 30 minutos e só pode ser usado uma vez.</CardDescription>
        </CardHeader>
        <CardContent>
          {!isApiModeEnabled() ? (
            <p className="text-sm text-muted-foreground">A recuperação por e-mail está disponível apenas quando o backend está ligado.</p>
          ) : success ? (
            <div className="space-y-4 text-center">
              <p className="rounded-md border border-primary/20 bg-primary/10 p-4 text-sm">Palavra-passe actualizada. As sessões anteriores foram terminadas.</p>
              <Button className="w-full" onClick={() => router.replace("/login")}>Voltar ao login</Button>
            </div>
          ) : !token ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-destructive">O link está incompleto ou já foi removido. Solicite uma nova recuperação.</p>
              <Button className="w-full" onClick={() => router.replace("/forgot-password")}>Solicitar novo link</Button>
            </div>
          ) : (
            <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-password">Nova palavra-passe</Label>
                <InputWithIcon id="reset-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" showPasswordToggle required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirm">Confirmar palavra-passe</Label>
                <InputWithIcon id="reset-confirm" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" showPasswordToggle required />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "A guardar..." : "Guardar nova palavra-passe"}</Button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-muted-foreground"><Link href="/login" className="font-medium text-primary hover:underline">Voltar ao login</Link></p>
        </CardContent>
      </Card>
    </section>
  );
}
