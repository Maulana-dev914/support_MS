"use client";

import { useState } from "react";
import Image from "next/image";
import { Building2, Phone, User } from "lucide-react";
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
import { FacultyDepartmentSelect } from "@/components/forms/faculty-department-select";
import { useAuth } from "@/components/providers/auth-provider";
import { roleLabels } from "@/lib/mock/data";
import { roleBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

export function CompleteProfileScreen() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? "");
  const [facultyId, setFacultyId] = useState(user?.facultyId ?? "");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [error, setError] = useState("");

  if (!user) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const result = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      jobTitle: jobTitle.trim(),
      facultyId,
      departmentId,
      profileComplete: true,
    });
    if (!result.ok) setError(result.error ?? "Erro ao guardar.");
  }

  return (
    <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <Card className="w-full max-w-2xl border-primary/20 shadow-md">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Image
                src="/tec-logo.png"
                alt="Tec Service"
                width={222}
                height={225}
                className="mb-3 size-20 object-contain"
              />
              <CardTitle className="text-primary">
                {user.profileComplete ? "O meu perfil" : "Complete o seu perfil"}
              </CardTitle>
              <CardDescription className="mt-1">
                {user.profileComplete
                  ? "Actualize os seus dados, faculdade e departamento."
                  : "Antes de usar o sistema, confirme os seus dados e associe-se à faculdade e departamento correctos."}
              </CardDescription>
            </div>
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                roleBadgeClass[user.role]
              )}
            >
              {roleLabels[user.role]}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="profile-name">Nome completo</Label>
                <InputWithIcon
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<User className="size-4 text-primary" />}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-phone">Telefone</Label>
                <InputWithIcon
                  id="profile-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+258 …"
                  icon={<Phone className="size-4 text-primary" />}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-job">Função / cargo</Label>
                <InputWithIcon
                  id="profile-job"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Ex.: Técnico administrativo"
                  icon={<Building2 className="size-4 text-primary" />}
                />
              </div>
            </div>

            <FacultyDepartmentSelect
              facultyId={facultyId}
              departmentId={departmentId}
              onFacultyChange={setFacultyId}
              onDepartmentChange={setDepartmentId}
            />

            <p className="text-muted-foreground text-xs">
              E-mail Tec Service: <strong>{user.email}</strong>
            </p>

            {error && (
              <p className="text-destructive text-sm">{error}</p>
            )}

            <Button type="submit" className="w-full sm:w-auto">
              Guardar e continuar
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
