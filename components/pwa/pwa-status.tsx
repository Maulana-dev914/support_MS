"use client";

import { useEffect, useState } from "react";

export function PwaStatus() {
  const [isStandalone, setIsStandalone] = useState(false);
  const [swRegistered, setSwRegistered] = useState<boolean | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        (window.navigator as Navigator & { standalone?: boolean }).standalone ===
          true);
    setIsStandalone(standalone);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => setSwRegistered(!!reg));
    } else {
      setSwRegistered(false);
    }
  }, []);

  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <div className="flex justify-between gap-4 rounded-lg border p-3">
        <dt className="text-muted-foreground">Instalada no telemóvel</dt>
        <dd className="font-medium">{isStandalone ? "Sim" : "Não"}</dd>
      </div>
      <div className="flex justify-between gap-4 rounded-lg border p-3">
        <dt className="text-muted-foreground">Service Worker</dt>
        <dd className="font-medium">
          {swRegistered === null
            ? "…"
            : swRegistered
              ? "Activo"
              : "Build produção"}
        </dd>
      </div>
      {!isStandalone && (
        <p className="text-muted-foreground col-span-full text-sm">
          Para instalar: abra no browser do telemóvel → menu → &quot;Adicionar ao
          ecrã principal&quot; ou &quot;Instalar aplicação&quot;.
        </p>
      )}
    </dl>
  );
}
