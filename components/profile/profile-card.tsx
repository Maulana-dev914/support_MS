"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { X, Building2, Mail, Phone, User, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InputWithIcon } from "@/components/ui/input-with-icon";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FacultyDepartmentSelect } from "@/components/forms/faculty-department-select";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { useAuth } from "@/components/providers/auth-provider";
import {
  getDepartment,
  getFaculty,
  getSettingsPath,
  roleHomePaths,
  roleLabels,
} from "@/lib/mock/data";
import { roleBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

interface ProfileCardProps {
  required?: boolean;
}

export function ProfileCard({ required }: ProfileCardProps) {
  const router = useRouter();
  const { user, updateProfile } = useAuth();
  const [editing, setEditing] = useState(required || !user?.profileComplete);
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? "");
  const [facultyId, setFacultyId] = useState(user?.facultyId ?? "");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone ?? "");
    setJobTitle(user.jobTitle ?? "");
    setFacultyId(user.facultyId);
    setDepartmentId(user.departmentId);
    setEditing(required || !user.profileComplete);
  }, [user, required]);

  if (!user) return null;

  const faculty = user.facultyName ? { name: user.facultyName } : getFaculty(user.facultyId);
  const department = user.departmentName ? { name: user.departmentName } : getDepartment(user.departmentId);
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function handleClose() {
    if (!user) return;
    if (required && !user.profileComplete) return;
    router.push(getSettingsPath(user.role));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError("");
    const result = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      jobTitle: jobTitle.trim(),
      facultyId,
      departmentId,
      profileComplete: true,
    });
    if (!result.ok) {
      setError(result.error ?? "Erro ao guardar.");
      return;
    }
    setSaved(true);
    setEditing(false);
    if (required) {
      router.push(roleHomePaths[user.role]);
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-lg">
        <div className="relative bg-gradient-to-r from-[#42A5F5] to-[#1E88E5] px-6 py-8">
          {!required && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-3 right-3 text-white hover:bg-white/20"
              onClick={handleClose}
              aria-label="Fechar"
            >
              <X className="size-5" />
            </Button>
          )}
          <div className="flex items-end gap-4">
            <Avatar className="size-16 border-4 border-white shadow-md">
              <AvatarFallback className="bg-sky-100 text-xl font-bold text-sky-900">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="pb-1 text-white">
              <h2 className="text-xl font-bold">O meu perfil</h2>
              <p className="text-sm text-sky-100">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="mb-4 flex justify-start">
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                roleBadgeClass[user.role]
              )}
            >
              {roleLabels[user.role]}
            </span>
          </div>

          {saved && (
            <DismissibleAlert
              message="Perfil actualizado com sucesso."
              onDismiss={() => setSaved(false)}
              variant="info"
              className="mb-4"
            />
          )}

          {editing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="p-name">Nome completo</Label>
                <InputWithIcon
                  id="p-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<User className="size-4 text-primary" />}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="p-phone">Telefone</Label>
                  <InputWithIcon
                    id="p-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    icon={<Phone className="size-4 text-primary" />}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="p-job">Função</Label>
                  <InputWithIcon
                    id="p-job"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    icon={<Briefcase className="size-4 text-primary" />}
                  />
                </div>
              </div>
              <FacultyDepartmentSelect
                facultyId={facultyId}
                departmentId={departmentId}
                onFacultyChange={setFacultyId}
                onDepartmentChange={setDepartmentId}
              />
              {error && (
                <DismissibleAlert
                  message={error}
                  onDismiss={() => setError("")}
                  variant="error"
                />
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button type="submit">Guardar</Button>
                {!required && user.profileComplete && (
                  <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-2">
              {[
                { icon: User, label: "Nome", value: user.name },
                { icon: Mail, label: "E-mail", value: user.email },
                ...(user.phone
                  ? [{ icon: Phone, label: "Telefone", value: user.phone }]
                  : []),
                {
                  icon: Building2,
                  label: "Unidade",
                  value: `${faculty?.name ?? "—"} · ${department?.name ?? "—"}`,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2.5"
                >
                  <row.icon className="text-primary size-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-muted-foreground text-xs">{row.label}</p>
                    <p className="truncate text-sm font-medium">{row.value}</p>
                  </div>
                </div>
              ))}
              <Button className="mt-3 w-full" onClick={() => setEditing(true)}>
                Editar perfil
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-center opacity-70">
        <Image
          src="/tec-logo.png"
          alt="Tec Service"
          width={222}
          height={225}
          className="size-16 object-contain"
        />
      </div>
    </div>
  );
}
