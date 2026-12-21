import { Link } from "@tanstack/react-router";
import { BuyButton } from "./buy-button";
import { money } from "@/lib/store-data";
import type { Product } from "@/lib/store-types";
import { usePricedProduct } from "@/lib/use-product-prices";
export function ProductCard({ product }: { product: Product }) {
  const p = usePricedProduct(product);
  return (
    <article className="fv-card">
      <Link to="/producto/$id" params={{ id: p.id }} className="fv-card__media">
        <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
        {Boolean(p.discount) && <span className="fv-card__badge">{p.discount}% OFF</span>}
      </Link>
      <BuyButton product={p} className="fv-card__add" label="Comprar" unavailable="No disponible" />
      <div className="fv-card__body">
        <Link to="/producto/$id" params={{ id: p.id }}>
          <h3 className="fv-card__title">{p.name}</h3>
        </Link>
        {p.rating && (
          <div className="fv-aval">
            <span className="fv-aval__stars">{"★★★★★".slice(0, Math.round(p.rating))}</span>
            <span>({p.reviewsCount ?? 0})</span>
          </div>
        )}
        <div className="fv-card__price">{money(p.price)}</div>
        {p.oldPrice && <s className="fv-card__old">{money(p.oldPrice)}</s>}
        <div className="fv-card__cuotas">{p.installments || "12x sin interés"}</div>
        <div className="fv-frete">Envío Gratis</div>
      </div>
    </article>
  );
}
