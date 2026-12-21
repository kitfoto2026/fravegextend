import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, ChevronLeft, ChevronRight, X, PartyPopper, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { trackViewContent } from "@/lib/tracking";
import { BuyButton } from "./buy-button";
import { money } from "@/lib/store-data";
import type { Product } from "@/lib/store-types";
import { stockMessage } from "@/lib/stock-config";
import { Countdown, Plain, StoreLayout } from "./chrome";
import { usePricedProduct } from "@/lib/use-product-prices";
export function ProductPage({ product }: { product: Product }) {
  const p = usePricedProduct(product);
  const [variant, setVariant] = useState(0),
    [image, setImage] = useState(0),
    [zoom, setZoom] = useState<{ images: string[]; index: number } | null>(null),
    [allReviews, setAllReviews] = useState(false),
    [sticky, setSticky] = useState(false),
    [bottles, setBottles] = useState(6);
  const buyRef = useRef<HTMLDivElement>(null);
  const selected = p.variants?.[variant];
  const images = selected?.images ?? p.images ?? [p.image];
  const title = selected?.name ?? p.name;
  const close = useCallback(() => setZoom(null), []);
  const move = useCallback(
    (by: number) =>
      setZoom((z) =>
        z ? { ...z, index: (z.index + by + z.images.length) % z.images.length } : null,
      ),
    [],
  );
  useEffect(() => {
    if (!zoom) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", key);
    };
  }, [zoom, close, move]);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setSticky(window.scrollY > 240 && !entries[0]?.isIntersecting),
    );
    const el = buyRef.current;
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [p.id]);
  useEffect(() => {
    trackViewContent(p);
  }, [p]);
  const reviews = p.reviews;
  return (
    <StoreLayout alternate>
      <section className="product-gallery">
        <Plain
          hidden={Boolean(p.video) && image === images.length}
          className="product-gallery-main"
          aria-label="Ampliar imagen del producto"
          onClick={() => setZoom({ images, index: image })}
        >
          <img
            src={images[image] ?? p.image}
            alt={title + " - imagen " + (image + 1)}
            fetchPriority="high"
          />
        </Plain>
        {p.video && image === images.length && (
          <iframe
            className="product-video"
            src={p.video}
            title="Video del producto"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
        <div className="product-dots">
          {images.map((src, i) => (
            <Plain
              key={src + i}
              aria-label={"Imagen " + (i + 1)}
              className={i === image ? "on" : ""}
              onClick={() => setImage(i)}
            />
          ))}
          {p.video && (
            <Plain
              aria-label="Video del producto"
              className={image === images.length ? "on" : ""}
              onClick={() => setImage(images.length)}
            />
          )}
        </div>
        <span className="product-image-count">
          {image + 1}/{images.length + (p.video ? 1 : 0)}
        </span>
      </section>
      <section className="product-info">
        <h2 className="product-brand">{p.brand.charAt(0) + p.brand.slice(1).toLowerCase()}</h2>
        <h1>
          {p.id === "dv-catena-cabernet-malbec-caja-6" && bottles === 12
            ? "Vino DV Catena Cabernet-Malbec Caja x 12 Botellas de 750 ml"
            : title}
        </h1>
        <p className="product-stock">{stockMessage(p.stockQuantity)}</p>
        {p.variants && (
          <>
            <p className="text-sm">Modelo: {selected?.label}</p>
            <div className="product-variants">
              {p.variants.map((v, i) => (
                <Plain
                  key={v.id}
                  aria-label={v.label}
                  aria-pressed={variant === i}
                  className={"product-variant " + (variant === i ? "on" : "")}
                  onClick={() => {
                    setVariant(i);
                    setImage(0);
                  }}
                >
                  <img src={v.image} alt={v.label} />
                </Plain>
              ))}
            </div>
          </>
        )}
        {p.id === "dv-catena-cabernet-malbec-caja-6" && (
          <div className="my-4">
            <p>Cantidad de botellas</p>
            <div className="flex gap-2">
              {[6, 12].map((n) => (
                <Button
                  key={n}
                  variant={n === bottles ? "default" : "outline"}
                  onClick={() => setBottles(n)}
                  aria-pressed={n === bottles}
                >
                  {n} botellas
                </Button>
              ))}
            </div>
            {bottles === 12 && (
              <p className="text-sm text-muted-foreground">
                Imagen ilustrativa de la caja de 6 botellas
              </p>
            )}
          </div>
        )}
        <div className="product-badges">
          {Boolean(p.discount) && <span>{p.discount}% OFF</span>}
          <span>
            <PartyPopper size={12} className="inline" /> ANIVERSARIO 115 AÑOS
          </span>
        </div>
        {p.id === "abir-wd8-robot-limpiavidrios" && p.oldPrice && (
          <p className="text-sm text-muted-foreground">
            Precio anterior: <s>{money(p.oldPrice)}</s>
          </p>
        )}
        <p className="product-price">{money(p.price)}</p>
        <p className="product-tax">Precio s/imp. nac. {money(Math.round(p.price * 0.826))}</p>
        <div className="product-coupon" role="group" aria-label="Cupón de descuento">
          <div className="product-coupon__info">
            <span className="product-coupon__icon" aria-hidden="true">
              <Tag size={16} />
            </span>
            <div>
              <strong>{p.coupon ? `Cupón ${p.coupon} activado` : "Cupón activado"}</strong>
              <small>Aplicado automáticamente en tu compra</small>
            </div>
          </div>
          <label className="product-coupon__control" htmlFor="product-coupon-switch">
            <span className="product-coupon__state">Activado</span>
            <Switch
              id="product-coupon-switch"
              className="product-coupon__switch"
              checked
              disabled
              onCheckedChange={() => {}}
              aria-label="Cupón de descuento siempre activado"
            />
          </label>
        </div>
        <div ref={buyRef}>
          <BuyButton product={p} className="product-buy" />
        </div>
      </section>
      <section className="product-timer">
        <Clock />
        <div>
          <small>EXTENDIDA</small>
          <strong>¡OFERTA POR TIEMPO LIMITADO!</strong>
        </div>
        <Countdown />
      </section>
      {p.specs && p.specs.length > 0 && (
        <section className="product-details">
          <h2>Especificaciones Técnicas</h2>
          <div className="text-center mb-6">
            <h3>{p.specTitle ?? title}</h3>
            {p.sku && <p>Artículo: {p.sku}</p>}
          </div>
          <h3>Características Técnicas</h3>
          {p.specs.map((group, i) => (
            <details key={group.title} open={i === 0}>
              <summary>{group.title}</summary>
              {group.items.map((row) => (
                <div key={row.label} className="product-spec-row">
                  <span>{row.label}</span>
                  <span>{row.value}</span>
                </div>
              ))}
            </details>
          ))}
        </section>
      )}
      <section className="product-details">
        <h3>Descripción</h3>
        <p>{p.description}</p>
      </section>
      {reviews && (
        <section className="product-details product-reviews">
          <h2>Opiniones del producto</h2>
          {reviews.total === 0 ? (
            <p>Todavía no hay opiniones verificadas para este producto.</p>
          ) : (
            <>
              <div className="flex items-center gap-6 mb-5">
                <div className="text-center">
                  <strong className="text-5xl">{reviews.average.toFixed(1)}</strong>
                  <div className="text-primary">★★★★★</div>
                  <p>{reviews.total} opiniones</p>
                </div>
                <div className="flex-1">
                  {reviews.distribution.map((d) => (
                    <div className="flex items-center gap-2 text-xs my-1" key={d.stars}>
                      <span>{d.stars} ★</span>
                      <progress className="flex-1" value={d.count} max={reviews.total} />
                      <span>{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              {(allReviews ? reviews.items : reviews.items.slice(0, 3)).map((r, i) => (
                <article key={r.author + i}>
                  <div className="flex justify-between text-xs">
                    <span className="text-primary">{"★★★★★".slice(0, r.rating)}</span>
                    <span className="text-muted-foreground">{r.date}</span>
                  </div>
                  {r.title && <h3>{r.title}</h3>}
                  <p>{r.comment}</p>
                  {r.images && (
                    <div className="product-review-images">
                      {r.images.map((src, j) => (
                        <Plain
                          key={src}
                          aria-label={"Ampliar foto de " + r.author}
                          onClick={() => setZoom({ images: r.images ?? [], index: j })}
                        >
                          <img src={src} alt={"Foto de " + r.author} loading="lazy" />
                        </Plain>
                      ))}
                    </div>
                  )}
                  <p className="text-xs">por {r.author}</p>
                </article>
              ))}
              {reviews.items.length > 3 && (
                <Button
                  variant="outline"
                  className="w-full mt-4"
                  onClick={() => setAllReviews((a) => !a)}
                >
                  {allReviews ? "Ver menos opiniones" : "Ver todas las opiniones"}
                </Button>
              )}
            </>
          )}
        </section>
      )}
      {sticky && (
        <div className="product-sticky">
          <div>
            <strong>{money(p.price)}</strong>
            <BuyButton product={p} className="product-buy" />
          </div>
        </div>
      )}
      {zoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Imagen ampliada"
          className="lightbox"
          onClick={close}
        >
          <Plain className="lightbox-close" aria-label="Cerrar imagen" onClick={close}>
            <X />
          </Plain>
          <Plain
            className="lightbox-prev"
            aria-label="Imagen anterior"
            onClick={(e) => {
              e.stopPropagation();
              move(-1);
            }}
          >
            <ChevronLeft />
          </Plain>
          <img src={zoom.images[zoom.index]} alt={title} onClick={(e) => e.stopPropagation()} />
          <Plain
            className="lightbox-next"
            aria-label="Imagen siguiente"
            onClick={(e) => {
              e.stopPropagation();
              move(1);
            }}
          >
            <ChevronRight />
          </Plain>
        </div>
      )}
    </StoreLayout>
  );
}
