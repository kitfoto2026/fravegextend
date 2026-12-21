import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin/admin-page";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [...storeHead("Panel administrativo", "Administración de precios, compras, integraciones y ventas rastreadas de Frávega.").meta, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminPage,
});
