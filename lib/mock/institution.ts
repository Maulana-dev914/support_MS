import type { Department, Faculty } from "@/lib/types";

/** Faculdades académicas da Universidade Rovuma */
export const faculties: Faculty[] = [
  { id: "fac-ciencias", name: "Faculdade de Ciências", acronym: "FC" },
  { id: "fac-letras", name: "Faculdade de Letras", acronym: "FL" },
  {
    id: "fac-sociais-filosofia",
    name: "Faculdade de Ciências Sociais e Filosofia",
    acronym: "FCSF",
  },
  { id: "fac-engenharias", name: "Faculdade de Engenharias", acronym: "FE" },
  {
    id: "fac-economicas",
    name: "Faculdade de Ciências Económica e Empresariais",
    acronym: "FCEE",
  },
  { id: "fac-desporto", name: "Faculdade de Ciências de Desporto", acronym: "FCD" },
  { id: "fac-direito", name: "Faculdade de Direito", acronym: "FD" },
  {
    id: "fac-educacao",
    name: "Faculdade de Educação e Psicologia",
    acronym: "FEP",
  },
  {
    id: "fac-alimentares",
    name: "Faculdade de Ciências Alimentares e Agrárias",
    acronym: "FCAA",
  },
  {
    id: "fac-servicos-centrais",
    name: "Serviços Centrais e Gabinetes",
    acronym: "SCG",
  },
];

const centralFacultyId = "fac-servicos-centrais";

const departmentNames: string[] = [
  "Departamento de Planificação e Orçamento",
  "Departamento de Estatística, Monitoria e Desenvolvimento Institucional",
  "Departamento de Assessoria Jurídica e Contencioso",
  "Departamento de Normalização e Divulgação da Legislação",
  "Departamento de Comunicação",
  "Departamento de Relações Públicas e Marketing",
  "Departamento de Política Institucional e Evidências",
  "Departamento de Avaliação, Gestão de Sistemas e Acreditação",
  "Departamento de Revisão Linguística",
  "Departamento de Apoio Técnico aos Órgãos Colegiais",
  "Departamento do Secretariado dos Órgãos Colegiais",
  "Departamento de Controlo Interno",
  "Departamento de Auditoria Interna",
  "Departamento de Cooperação",
  "Departamento de Programas e Mobilidades",
  "Departamento de Acompanhamento das Queixas e Petições",
  "Departamento de Correspondência e Classificação de Documentos",
  "Departamento de Gestão de Pessoal",
  "Departamento de Informação de Pessoal e Previdência Social",
  "Departamento de Execução Orçamental e Contabilidade Pública",
  "Departamento de Salários e Abonos",
  "Departamento de Fundos Externos e Doações",
  "Departamento de Assistência Financeira das Unidades Orgânicas",
  "Departamento de Gestão Patrimonial e Segurança",
  "Departamento de Logística e Inventariação",
  "Departamento de Manutenção",
  "Departamento de Infraestrutura Tecnológica e Assistência Técnica",
  "Departamento de Procurment e Aquisição",
  "Departamento de Registo de Informação",
  "Departamento de Certificação e Autenticidade",
  "Departamento de Processamento e Gestão de Dados",
  "Departamento de Desenvolvimento Curricular",
  "Departamento de Graduação",
  "Departamento das Práticas Técnico Profissionalizantes e Estágio",
  "Departamento de Admissão e Avaliação do Processo de Formação",
  "Departamento de Pós-Graduação, Pesquisa, Inovação e Publicação",
  "Departamento de Extensão Universitária",
  "Departamento de Formação e Desenvolvimento do Corpo Docente e de Investigadores",
  "Departamento de Estudos e Mobilização de Projectos",
];

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const departments: Department[] = departmentNames.map((name) => ({
  id: `dep-${slugify(name)}`,
  name,
  facultyId: centralFacultyId,
}));

/** Departamentos típicos por faculdade académica (simulação) */
const academicDeptTemplates: Record<string, string[]> = {
  "fac-ciencias": [
    "Departamento de Matemática",
    "Departamento de Física",
    "Departamento de Química",
  ],
  "fac-letras": [
    "Departamento de Línguas",
    "Departamento de Literatura",
  ],
  "fac-engenharias": [
    "Departamento de Engenharia Informática",
    "Departamento de Engenharia Civil",
  ],
  "fac-direito": ["Departamento de Direito Público", "Departamento de Direito Privado"],
  "fac-educacao": [
    "Departamento de Ciências da Educação",
    "Departamento de Psicologia",
  ],
};

for (const [facultyId, names] of Object.entries(academicDeptTemplates)) {
  for (const name of names) {
    departments.push({
      id: `dep-${slugify(name)}`,
      name,
      facultyId,
    });
  }
}

export function getFaculty(id: string) {
  return faculties.find((f) => f.id === id);
}

export function getDepartment(id: string) {
  return departments.find((d) => d.id === id);
}

export function getDepartmentsByFaculty(facultyId: string) {
  return departments.filter((d) => d.facultyId === facultyId);
}
