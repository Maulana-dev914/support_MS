"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InputWithIcon } from "@/components/ui/input-with-icon";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";
import { INSTITUTIONAL_DOMAIN } from "@/lib/mock/data";

type Step = "email" | "reset";

export function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset, resetPassword, institutionalEmails } = useAuth();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);

  function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const result = requestPasswordReset(email);
    if (!result.ok) {
      setError(result.error ?? "Erro.");
      return;
    }
    setDemoCode(result.demoCode ?? null);
    setStep("reset");
  }

  function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("As palavras-passe não coincidem.");
      return;
    }
    const result = resetPassword({ email, code, password });
    if (!result.ok) {
      setError(result.error ?? "Erro.");
      return;
    }
    router.push("/login?recuperado=1");
  }

  return (
    <section className="bg-muted flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md border-primary/20">
        <CardHeader className="items-center text-center">
          <Image
            src="/logo.png"
            alt="Universidade Rovuma"
            width={222}
            height={225}
            className="mx-auto mb-2 size-24 object-contain"
          />
          <CardTitle className="text-primary">
            {step === "email" ? "Recuperar palavra-passe" : "Nova palavra-passe"}
          </CardTitle>
          <CardDescription>
            {step === "email"
              ? `Enviaremos um código para o seu e-mail ${INSTITUTIONAL_DOMAIN}`
              : "Introduza o código e defina uma nova palavra-passe"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "email" ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fp-email">E-mail institucional</Label>
                <InputWithIcon
                  id="fp-email"
                  type="email"
                  list="fp-emails"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`nome${INSTITUTIONAL_DOMAIN}`}
                  autoComplete="email"
                  icon={<User className="size-4 text-primary" />}
                  required
                />
                <datalist id="fp-emails">
                  {institutionalEmails.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>
              {error && <p className="text-destructive text-sm">{error}</p>}
              <Button type="submit" className="w-full">
                <Mail className="mr-2 size-4" />
                Enviar código
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {demoCode && (
                <p className="bg-primary/10 text-primary rounded-md border border-primary/20 p-3 text-sm">
                  <strong>Simulação:</strong> código enviado:{" "}
                  <code className="font-mono font-bold">{demoCode}</code>
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="code">Código de 5 dígitos</Label>
                <InputWithIcon
                  id="code"
                  inputMode="numeric"
                  maxLength={5}
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 5))
                  }
                  className="text-center text-lg tracking-widest"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-pass">Nova palavra-passe</Label>
                <InputWithIcon
                  id="new-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  showPasswordToggle
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-pass">Confirmar</Label>
                <InputWithIcon
                  id="confirm-pass"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  showPasswordToggle
                  required
                />
              </div>
              {error && <p className="text-destructive text-sm">{error}</p>}
              <Button type="submit" className="w-full">
                Guardar nova palavra-passe
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setStep("email")}
              >
                Voltar
              </Button>
            </form>
          )}
          <p className="text-muted-foreground mt-6 text-center text-sm">
            <Link href="/login" className="text-primary font-medium hover:underline">
              Voltar ao login
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
