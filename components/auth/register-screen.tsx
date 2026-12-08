"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { User } from "lucide-react";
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
import { INSTITUTIONAL_DOMAIN, isInstitutionalEmail } from "@/lib/mock/data";

type Step = "form" | "verify";

export function RegisterScreen() {
  const { setPendingRegistration, register, pendingCode, institutionalEmails } =
    useAuth();
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Indique o seu nome completo.");
      return;
    }
    if (!isInstitutionalEmail(email)) {
      setError(`O e-mail deve terminar em ${INSTITUTIONAL_DOMAIN}.`);
      return;
    }
    if (password.length < 6) {
      setError("A palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As palavras-passe não coincidem.");
      return;
    }

    const generated = setPendingRegistration({ name, email, password });
    setDemoCode(generated);
    setStep("verify");
  }

  function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (code.length !== 5) {
      setError("Introduza o código de 5 dígitos enviado por e-mail.");
      return;
    }
    const result = register({ name, email, password, code });
    if (!result.ok) setError(result.error ?? "Erro no registo.");
  }

  return (
    <section className="bg-muted min-h-screen">
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md border-primary/20">
          <CardHeader className="items-center text-center">
            <Image
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/support-ms-mark.svg`}
              alt="Support_MS"
              width={222}
              height={225}
              className="mx-auto mb-2 size-24 object-contain"
              priority
            />
            <CardTitle className="text-primary">
              {step === "form" ? "Criar conta" : "Verificar e-mail"}
            </CardTitle>
            <CardDescription>
              {step === "form"
                ? `Registo para solicitantes com e-mail ${INSTITUTIONAL_DOMAIN}`
                : "Introduza o código de 5 dígitos enviado para o seu e-mail"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === "form" ? (
              <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome completo</Label>
                  <InputWithIcon
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    icon={<User className="size-4 text-primary" />}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">E-mail institucional</Label>
                  <InputWithIcon
                    id="reg-email"
                    type="email"
                    list="reg-emails"
                    placeholder={`nome${INSTITUTIONAL_DOMAIN}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    icon={<User className="size-4 text-primary" />}
                    required
                  />
                  <datalist id="reg-emails">
                    {institutionalEmails.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Palavra-passe</Label>
                  <InputWithIcon
                    id="reg-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    showPasswordToggle
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm">Confirmar palavra-passe</Label>
                  <InputWithIcon
                    id="confirm"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    showPasswordToggle
                    required
                  />
                </div>
                {error && (
                  <p className="text-destructive text-sm">{error}</p>
                )}
                <Button type="submit" className="w-full">
                  Continuar
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} className="flex flex-col gap-4">
                {(demoCode || pendingCode) && (
                  <p className="bg-primary/10 text-primary rounded-md border border-primary/20 p-3 text-sm">
                    <strong>Simulação:</strong> código enviado:{" "}
                    <code className="font-mono">{demoCode ?? pendingCode}</code>
                  </p>
                )}
                <div className="space-y-2">
                  <Label htmlFor="code">Código de verificação</Label>
                  <InputWithIcon
                    id="code"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="00000"
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 5))
                    }
                    className="text-center text-2xl tracking-[0.5em]"
                    required
                  />
                </div>
                {error && (
                  <p className="text-destructive text-sm">{error}</p>
                )}
                <Button type="submit" className="w-full">
                  Validar e concluir registo
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setStep("form")}
                >
                  Voltar
                </Button>
              </form>
            )}

            <p className="text-muted-foreground mt-6 text-center text-sm">
              Já tem conta?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline">
                Entrar
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
