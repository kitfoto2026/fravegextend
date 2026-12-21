import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/components/store/chrome";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/faq")({
  head: () =>
    storeHead(
      "Preguntas Frecuentes",
      "Consultá información sobre envíos, pagos, cambios, devoluciones y garantía en Frávega.",
    ),
  component: Faq,
});
const questions = [
  [
    "¿Cuánto demora el envío?",
    "Despachamos en 24 horas hábiles y la entrega demora entre 3 y 7 días hábiles según tu provincia. El envío es gratis a todo el país.",
  ],
  [
    "¿Qué medios de pago aceptan?",
    "Tarjeta de crédito y débito en hasta 12 cuotas y transferencia bancaria por CBU/CVU.",
  ],
  [
    "¿Puedo cambiar o devolver mi compra?",
    "Sí, tenés 10 días corridos desde que recibís el producto para solicitar el cambio o la devolución.",
  ],
  [
    "¿Los productos tienen garantía?",
    "Todos los productos son originales y cuentan con garantía oficial del fabricante.",
  ],
  [
    "¿Cómo sigo mi pedido?",
    "Te enviamos el código de seguimiento por email apenas el paquete sale de nuestro depósito.",
  ],
];
function Faq() {
  return (
    <StoreLayout>
      <section className="fv-info">
        <div className="fv-width">
          <h1>Preguntas Frecuentes</h1>
          {questions.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </section>
    </StoreLayout>
  );
}
