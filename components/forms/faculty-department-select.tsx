"use client";

import { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { apiRequest, isApiModeEnabled } from "@/lib/api/client";
import type { Department, Faculty } from "@/lib/types";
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
  facultyOptions?: Faculty[];
  departmentOptions?: Department[];
}

export function FacultyDepartmentSelect({
  facultyId,
  departmentId,
  onFacultyChange,
  onDepartmentChange,
  disabled,
  facultyOptions,
  departmentOptions,
}: FacultyDepartmentSelectProps) {
  const [apiFaculties, setApiFaculties] = useState<Faculty[]>([]);
  const [apiDepartments, setApiDepartments] = useState<Department[]>([]);
  const [apiStructureLoaded, setApiStructureLoaded] = useState(false);
  const availableFaculties = facultyOptions ?? (isApiModeEnabled() ? apiFaculties : faculties);
  const availableDepartments = departmentOptions ?? (isApiModeEnabled() ? apiDepartments : undefined);

  const [depts, setDepts] = useState<Department[]>(
    facultyId ? (availableDepartments ? availableDepartments.filter((item) => item.facultyId === facultyId) : getDepartmentsByFaculty(facultyId)) : []
  );

  useEffect(() => {
    if (!isApiModeEnabled() || facultyOptions || departmentOptions) return;
    let active = true;
    void apiRequest<Array<{ id: string; name: string; acronym: string; departments: Array<{ id: string; name: string }> }>>("/api/v1/organization/structure")
      .then((units) => {
        if (!active) return;
        setApiFaculties(units.map((unit) => ({ id: unit.id, name: unit.name, acronym: unit.acronym })));
        setApiDepartments(units.flatMap((unit) => unit.departments.map((department) => ({ id: department.id, name: department.name, facultyId: unit.id }))));
        setApiStructureLoaded(true);
      })
      .catch(() => { if (active) setApiStructureLoaded(true); });
    return () => { active = false; };
  }, [facultyOptions, departmentOptions]);

  const facultyLabel = useMemo(
    () => availableFaculties.find((f) => f.id === facultyId)?.name,
    [facultyId, availableFaculties]
  );

  const departmentLabel = useMemo(
    () => depts.find((d) => d.id === departmentId)?.name,
    [depts, departmentId]
  );

  useEffect(() => {
    if (facultyId) {
      const list = availableDepartments ? availableDepartments.filter((item) => item.facultyId === facultyId) : getDepartmentsByFaculty(facultyId);
      setDepts(list);
      if (departmentId && list.length > 0 && !list.some((d) => d.id === departmentId)) {
        onDepartmentChange("");
      }
    } else {
      setDepts([]);
    }
  }, [facultyId, departmentId, onDepartmentChange, availableDepartments, apiStructureLoaded]);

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
            {availableFaculties.map((f) => (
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
