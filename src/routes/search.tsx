import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/search")({
  validateSearch: z.object({ q: z.string().catch("").default("") }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/busca", search: { q: search.q } });
  },
  head: () => storeHead("Búsqueda", "Encontrá productos y ofertas de Frávega."),
});
