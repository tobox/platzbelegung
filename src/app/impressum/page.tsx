import { PageHeader } from "@/components/ui";
import { OPERATOR } from "@/lib/legal";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Impressum", description: pageDescription("/impressum") };

export default function ImpressumPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Impressum" />
      <div className="card prose-legal p-6">
        <h2 className="!mt-0">Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG)</h2>
        <p>
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.place}
        </p>

        <h3>Kontakt</h3>
        <p>
          Telefon: {OPERATOR.phone}

          <br />
          E-Mail: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
        </p>

        <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
        <p>
          {OPERATOR.name}, Anschrift wie oben.
        </p>

        <h2>Über dieses Angebot</h2>
        <p>
          Diese Webanwendung dient der Abstimmung der Platzbelegung zwischen JFV Bensheim/Auerbach, TSV Auerbach,
          FC 07 Bensheim, FC Italia/SKV Amed Bensheim und FSG Bensheim. Die Spieltermine werden aus den öffentlich
          zugänglichen Spielplänen auf fussball.de übernommen; maßgeblich sind stets die Angaben im DFBnet bzw. auf
          fussball.de.
        </p>

        <h2>Haftung für Inhalte</h2>
        <p>
          Die Inhalte dieser Seiten wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und
          Aktualität der Belegungs- und Spielzeiten können wir jedoch keine Gewähr übernehmen. Als Diensteanbieter sind
          wir für eigene Inhalte nach den allgemeinen Gesetzen verantwortlich. Wir sind nicht verpflichtet, übermittelte
          oder gespeicherte fremde Informationen zu überwachen. Sobald uns eine Rechtsverletzung bekannt wird, entfernen
          wir die betreffenden Inhalte umgehend.
        </p>

        <h2>Haftung für Links</h2>
        <p>
          Unser Angebot enthält Links zu externen Websites Dritter (z. B. fussball.de), auf deren Inhalte wir keinen
          Einfluss haben. Für diese fremden Inhalte ist stets der jeweilige Anbieter verantwortlich. Bei Bekanntwerden von
          Rechtsverletzungen entfernen wir derartige Links umgehend.
        </p>

        <h2>Urheberrecht</h2>
        <p>
          Die durch den Betreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht.
          Vereinslogos und -namen sind Eigentum der jeweiligen Vereine.
        </p>

        <h2>Verbraucherstreitbeilegung</h2>
        <p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      </div>
    </div>
  );
}
