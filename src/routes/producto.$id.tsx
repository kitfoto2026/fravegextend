import { createFileRoute, notFound } from "@tanstack/react-router";
import { ProductPage } from "@/components/store/product";
import { getProduct } from "@/lib/store-data";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/producto/$id")({
  loader: ({ params }) => {
    const product = getProduct(params.id);
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData }) =>
    storeHead(
      loaderData?.name ?? "Producto no disponible",
      loaderData?.description ?? "Consultá los productos y ofertas de Frávega.",
      loaderData?.image,
    ),
  component: Product,
});
function Product() {
  const p = Route.useLoaderData();
  return <ProductPage key={p.id} product={p} />;
}
