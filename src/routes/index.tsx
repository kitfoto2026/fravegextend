import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/store/home";
import { assets, banners } from "@/lib/store-data";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/")({
  head: () =>
    storeHead(
      "Frávega — Ofertas únicas",
      "Encontrá ofertas, productos para tu hogar y tecnología en Frávega. Envío gratis y hasta 12 cuotas.",
      assets[banners[0] ?? ""],
    ),
  component: HomePage,
});
