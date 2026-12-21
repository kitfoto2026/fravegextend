import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/components/store/chrome";
import { storeHead } from "@/lib/store-meta";
export const Route = createFileRoute("/contacto")({
  head: () =>
    storeHead(
      "Atención al cliente",
      "Contactá al equipo de atención al cliente de Frávega por teléfono o email.",
    ),
  component: Contact,
});
function Contact() {
  return (
    <StoreLayout>
      <section className="fv-info fv-page">
        <div className="fv-width">
          <h1>Atención al cliente</h1>
          <p>
            Estamos para ayudarte de lunes a viernes de 09:00 a 18:00 y sábados de 09:00 a 13:00.
          </p>
          <p>
            Teléfono: <a href="tel:5411953172118">+54 11 95317-2118</a>
          </p>
          <p>
            Email: <a href="mailto:cobranzas@fravega.com">cobranzas@fravega.com</a>
          </p>
        </div>
      </section>
    </StoreLayout>
  );
}
