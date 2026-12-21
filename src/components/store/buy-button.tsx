import { Button } from "@/components/ui/button";
import { useCheckoutUrl } from "@/lib/store-config";
import { trackInitiateCheckout } from "@/lib/tracking";
import type { Product } from "@/lib/store-types";

export function BuyButton({
  product,
  className,
  label = "Comprar ahora",
  unavailable = "No disponible por el momento",
}: {
  product: Pick<Product, "id" | "name" | "price">;
  className?: string;
  label?: string;
  unavailable?: string;
}) {
  const url = useCheckoutUrl(product.id);
  if (!url)
    return (
      <Button className={className} disabled title={url === null ? "No disponible" : undefined}>
        {url === null ? unavailable : label}
      </Button>
    );
  return (
    <Button asChild className={className}>
      <a href={url} rel="noopener" onClick={() => trackInitiateCheckout(product)}>
        {label}
      </a>
    </Button>
  );
}
