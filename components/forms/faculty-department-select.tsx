"use client";

import { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  faculties,
  getDepartmentsByFaculty,
} from "@/lib/mock/data";

interface FacultyDepartmentSelectProps {
  facultyId: string;
  departmentId: string;
  onFacultyChange: (id: string) => void;
  onDepartmentChange: (id: string) => void;
  disabled?: boolean;
}

export function FacultyDepartmentSelect({
  facultyId,
  departmentId,
  onFacultyChange,
  onDepartmentChange,
  disabled,
}: FacultyDepartmentSelectProps) {
  const [depts, setDepts] = useState(
    facultyId ? getDepartmentsByFaculty(facultyId) : []
  );

  const facultyLabel = useMemo(
    () => faculties.find((f) => f.id === facultyId)?.name,
    [facultyId]
  );

  const departmentLabel = useMemo(
    () => depts.find((d) => d.id === departmentId)?.name,
    [depts, departmentId]
  );

  useEffect(() => {
    if (facultyId) {
      const list = getDepartmentsByFaculty(facultyId);
      setDepts(list);
      if (departmentId && !list.some((d) => d.id === departmentId)) {
        onDepartmentChange("");
      }
    } else {
      setDepts([]);
    }
  }, [facultyId, departmentId, onDepartmentChange]);

  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <Label>Faculdade / unidade</Label>
        <Select
          value={facultyId || undefined}
          onValueChange={(v) => {
            if (v) {
              onFacultyChange(v);
              onDepartmentChange("");
            }
          }}
          disabled={disabled}
        >
          <SelectTrigger className="w-full max-w-full min-w-0 border-primary/20">
            <SelectValue placeholder="Seleccione a faculdade">
              {facultyLabel}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-w-[min(100vw-2rem,24rem)]">
            {faculties.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-w-0 space-y-2">
        <Label>Departamento</Label>
        <Select
          value={departmentId || undefined}
          onValueChange={(v) => v && onDepartmentChange(v)}
          disabled={disabled || !facultyId}
        >
          <SelectTrigger className="w-full max-w-full min-w-0 border-primary/20">
            <SelectValue placeholder="Seleccione o departamento">
              {departmentLabel}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-64 max-w-[min(100vw-2rem,24rem)]">
            {depts.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
