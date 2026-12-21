import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { trackingQuery } from "@/lib/store-config";
import { initTracking, readConsent, trackPageView, writeConsent } from "@/lib/tracking";

export function TrackingManager() {
  const { data } = useQuery(trackingQuery);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [consent, setConsent] = useState<string | null | undefined>(undefined);
  const last = useRef("");
  useEffect(() => setConsent(readConsent()), []);
  const enabled = Boolean(data && (data.meta_enabled || data.google_enabled));
  useEffect(() => {
    if (!data || consent !== "granted" || path.startsWith("/admin")) return;
    initTracking(data);
    if (last.current === path) return;
    last.current = path;
    trackPageView(path);
  }, [data, consent, path]);
  if (!enabled || consent !== null || path.startsWith("/admin")) return null;
  return (
    <div
      role="dialog"
      aria-label="Preferencias de cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-background p-4 shadow-lg"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 text-sm sm:flex-row sm:items-center">
        <p className="min-w-0 flex-1">
          Usamos cookies de medición y publicidad (Meta y Google) para mejorar tu experiencia.
          ¿Aceptás su uso?
        </p>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            onClick={() => {
              writeConsent("denied");
              setConsent("denied");
            }}
          >
            Rechazar
          </Button>
          <Button
            onClick={() => {
              writeConsent("granted");
              setConsent("granted");
            }}
          >
            Aceptar
          </Button>
        </div>
      </div>
    </div>
  );
}
