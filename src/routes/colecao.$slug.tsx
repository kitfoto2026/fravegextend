import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/store/catalog";
import { collectionProducts, collectionTitle } from "@/lib/store-data";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/colecao/$slug")({
  loader: ({ params }) => ({
    title: collectionTitle(params.slug),
    items: collectionProducts(params.slug),
  }),
  head: ({ loaderData }) =>
    storeHead(
      loaderData?.title ?? "Productos",
      "Descubrí " + (loaderData?.title ?? "productos") + " en Frávega, con ofertas y envío gratis.",
    ),
  component: Collection,
});
function Collection() {
  const { title, items } = Route.useLoaderData();
  return <CatalogPage title={title} items={items} />;
}
