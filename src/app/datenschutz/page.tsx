import { PageHeader } from "@/components/ui";
import { OPERATOR, PRIVACY_DATE, SUPERVISORY_AUTHORITY } from "@/lib/legal";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Datenschutz", description: pageDescription("/datenschutz") };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Datenschutzerklärung" subtitle={`für die Webanwendung „Fußball in Bensheim“ · Stand ${PRIVACY_DATE}`} />
      <div className="card prose-legal p-6">
        <h2 className="!mt-0">1. Verantwortlicher</h2>
        <p>
          {OPERATOR.name}
          <br />
          {OPERATOR.street}, {OPERATOR.place}
          <br />
          Telefon: {OPERATOR.phone} · E-Mail: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
        </p>

        <h2>2. Zweck dieser Anwendung</h2>
        <p>
          Die Anwendung zeigt die Belegung der Sportplätze in Bensheim durch Training und Spiele und ermöglicht den
          Trainerinnen und Trainern der beteiligten Vereine (JFV Bensheim/Auerbach, TSV Auerbach, FC 07 Bensheim,
          FC Italia/SKV Amed Bensheim, FSG Bensheim), Trainings abzusagen, freie Zeiten zu übernehmen und Plätze zu buchen.
        </p>

        <h2>3. Aufruf der Seiten (ohne Anmeldung)</h2>
        <p>
          Die Belegungsübersicht ist ohne Anmeldung nutzbar. Beim Aufruf verarbeitet der Webserver technisch notwendige
          Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, übertragene Datenmenge, Browser-Kennung), um die Seite
          auszuliefern und den sicheren Betrieb zu gewährleisten. Die Anwendung selbst legt diese Daten nicht in ihrer
          Datenbank ab; Protokolldateien des Servers werden spätestens nach 14 Tagen gelöscht.
        </p>
        <p>Rechtsgrundlage ist unser berechtigtes Interesse an einem stabilen und sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).</p>
        <p>
          Es werden keine Werbung, keine Tracking-Dienste Dritter und keine eingebundenen Inhalte Dritter (z. B. Schriftarten,
          Videos oder Social-Media-Plugins) verwendet. Beim Aufruf werden daher keine Daten an Dritte übermittelt (Ausnahme:
          Kartenkacheln auf der Seite „Plätze &amp; Anfahrt“, siehe unten).
        </p>

        <h3>Besucherstatistik (Umami)</h3>
        <p>
          Um zu sehen, wie die Seiten genutzt werden und was wir verbessern können, verwenden wir das Statistikprogramm Umami.
          Es läuft auf unserem eigenen Server (statistik.fussball-bensheim.de); es werden keine Daten an Dritte weitergegeben.
          Umami setzt <strong>keine Cookies</strong> und erstellt keine Profile über mehrere Websites oder über längere Zeit.
        </p>
        <p>
          Erfasst werden: aufgerufene Seite, Zeitpunkt, die Seite, von der Sie kommen (Referrer), Browser, Betriebssystem,
          Gerätetyp, Bildschirmgröße, Sprache sowie das aus der IP-Adresse abgeleitete Land bzw. die Region. Außerdem zählen
          wir Klicks auf einzelne Knöpfe (z. B. „Route“, „Teilen“, „Kontakt speichern“) ohne Bezug zu Ihrer Person. Die
          IP-Adresse wird nicht gespeichert. Damit Besuche gezählt werden können, bildet Umami aus IP-Adresse, Browser und einem
          regelmäßig wechselnden Zufallswert eine nicht umkehrbare Kennung; ein Wiedererkennen über diesen Zeitraum hinaus
          ist nicht möglich. Bei angemeldeten Nutzern wird nur vermerkt, dass der Aufruf angemeldet erfolgte, nicht von wem.
          Das Zugriffsprotokoll des Statistik-Servers speichert keine IP-Adressen.
        </p>
        <p>
          Rechtsgrundlage ist unser berechtigtes Interesse an einer bedarfsgerechten Gestaltung des Angebots (Art. 6 Abs. 1
          lit. f DSGVO). Soweit dabei Informationen aus Ihrem Endgerät gelesen werden (z. B. Bildschirmgröße, Sprache), ist dies
          für die von Ihnen gewünschte Nutzung unbedingt erforderlich bzw. erfolgt nur in technisch zwingendem Umfang (§ 25
          Abs. 2 TDDDG). Sie können der Erfassung jederzeit widersprechen (Art. 21 DSGVO), z. B. indem Sie in Ihrem Browser
          JavaScript für statistik.fussball-bensheim.de blockieren oder einen Inhaltsblocker verwenden; ein formloser Hinweis
          an uns genügt ebenfalls. Die Statistikdaten werden nach spätestens 24 Monaten gelöscht.
        </p>

        <h2>4. Cookies</h2>
        <p>
          Erst nach der Anmeldung wird ein einziges, technisch notwendiges Cookie („session“) gesetzt. Es enthält eine
          zufällige Sitzungskennung, damit Sie angemeldet bleiben, und wird nach 30 Tagen oder beim Abmelden gelöscht.
          Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs. 1 lit. b und f DSGVO. Eine Einwilligung ist
          hierfür nicht erforderlich.
        </p>

        <h2>5. Zugänge für Trainerinnen und Trainer</h2>
        <p>Zugänge werden ausschließlich von der Platzverwaltung angelegt. Dabei verarbeiten wir:</p>
        <ul>
          <li>Name, E-Mail-Adresse (zugleich Benutzername), optional Telefonnummer – Name und Telefonnummer werden nur dann öffentlich auf der Teamseite angezeigt, wenn der Trainer dies selbst in seinem Konto einschaltet (jederzeit widerruflich)</li>
          <li>Vereinszugehörigkeit und betreute Mannschaften</li>
          <li>Passwort – ausschließlich als nicht umkehrbarer Hashwert (Argon2) gespeichert</li>
          <li>
            optional Geburtsdatum und Anschrift – nur wenn Sie diese selbst in Ihrem Konto eintragen, um die Bestätigung des
            Vereins für ein erweitertes Führungszeugnis (§ 72a SGB VIII, § 30a BZRG) zu erstellen. Die Angaben sind für andere
            Nutzer nicht sichtbar, stehen nicht im Änderungsprotokoll und können von Ihnen jederzeit gelöscht werden (Felder
            leeren und speichern). Das Dokument wird bei jedem Abruf neu erstellt und nicht gespeichert.
          </li>
          <li>Zeitpunkt der letzten Anmeldung</li>
          <li>
            von Ihnen vorgenommene Absagen und Buchungen einschließlich Zeitpunkt und optional angegebenem Grund
          </li>
          <li>
            ein Änderungsprotokoll: welche Daten Sie wann angelegt, geändert oder gelöscht haben (nur für Administratoren einsehbar,
            Aufbewahrung 12 Monate)
          </li>
        </ul>
        <p>
          Zweck ist die Organisation des Trainings- und Spielbetriebs. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO
          (Tätigkeit als Trainerin oder Trainer im Rahmen der Vereinsmitgliedschaft bzw. des Ehrenamts) sowie unser
          berechtigtes Interesse an einer geordneten Platzvergabe (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <p>
          Namen und Kontaktdaten der Trainerinnen und Trainer sind nur für angemeldete Nutzer sichtbar. Öffentlich
          angezeigt werden lediglich Mannschaftsnamen, Belegungszeiten und – bei Absagen – der optional angegebene Grund.
          Bitte geben Sie dort keine personenbezogenen Angaben (z. B. Krankheiten) an.
        </p>

        <h2>6. Spieltermine von fussball.de</h2>
        <p>
          Spieltermine, Mannschaftsnamen und Spielorte werden aus den öffentlich zugänglichen Vereinsspielplänen auf
          fussball.de (DFBnet) übernommen. Personenbezogene Daten von Spielerinnen und Spielern werden dabei nicht
          verarbeitet.
        </p>

        <h3>Kartendarstellung (Plätze &amp; Anfahrt)</h3>
        <p>
          Die Seite „Plätze &amp; Anfahrt“ lädt Kartenkacheln von OpenStreetMap (OpenStreetMap Foundation, St John’s Innovation
          Centre, Cowley Road, Cambridge, CB4 0WS, Großbritannien). Dabei wird Ihre IP-Adresse an deren Server übermittelt; das ist
          technisch nötig, um die Karte anzuzeigen (Art. 6 Abs. 1 lit. f DSGVO). Die Kacheln werden nur auf dieser Seite geladen.
          Die Knöpfe „Route“ und „Apple Karten“ öffnen erst nach Antippen den jeweiligen Kartendienst. Details:{" "}
          <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noopener noreferrer">Datenschutzerklärung der OSMF</a>.
        </p>

        <h2>7. Teamfotos</h2>
        <p>
          Trainerinnen und Trainer können für ihre Mannschaft ein Teamfoto je Saison hochladen. Es wird öffentlich auf der Seite
          „Teams“ und auf der jeweiligen Teamseite angezeigt. Vor dem Hochladen muss die Trainerin bzw. der Trainer bestätigen,
          dass alle abgebildeten Personen – bei Minderjährigen deren Erziehungsberechtigte – mit der Veröffentlichung einverstanden
          sind. Rechtsgrundlage ist diese Einwilligung (Art. 6 Abs. 1 lit. a DSGVO); sie kann jederzeit mit Wirkung für die Zukunft
          widerrufen werden, indem Sie sich an die Trainerin bzw. den Trainer der Mannschaft oder an den oben genannten
          Verantwortlichen wenden. Das Foto wird dann unverzüglich aus der Veröffentlichung genommen.
        </p>
        <p>
          Beim Hochladen wird das Bild verkleinert, und alle eingebetteten Metadaten (z. B. Aufnahmeort/GPS-Koordinaten,
          Kameramodell, Aufnahmezeit) werden entfernt. Gespeichert werden das Bild, die Mannschaft, die Saison, wer es hochgeladen
          hat und der Zeitpunkt der Bestätigung. Fotos früherer Saisons werden aufbewahrt, bis sie gelöscht werden oder die
          Einwilligung widerrufen wird.
        </p>

        <h2>8. Speicherort und Empfänger</h2>
        <p>
          Die Daten (einschließlich der Besucherstatistik) werden in Datenbanken auf einem vom Betreiber betriebenen Server
          gespeichert und nicht an Dritte weitergegeben. Zugriff haben nur die Administratoren der Platzverwaltung. Eine Übermittlung in Drittländer
          findet nicht statt.
        </p>

        <h2>9. Speicherdauer</h2>
        <p>
          Zugangsdaten werden gelöscht, sobald die Trainertätigkeit endet und der Zugang durch die Platzverwaltung
          entfernt wird. Absagen und Buchungen bleiben zur Nachvollziehbarkeit der Platzbelegung erhalten; der Bezug zur
          Person wird mit dem Löschen des Zugangs entfernt.
        </p>

        <h2>10. Ihre Rechte</h2>
        <p>Sie haben gegenüber dem Betreiber folgende Rechte hinsichtlich Ihrer personenbezogenen Daten:</p>
        <ul>
          <li>Auskunft (Art. 15 DSGVO)</li>
          <li>Berichtigung (Art. 16 DSGVO)</li>
          <li>Löschung (Art. 17 DSGVO)</li>
          <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
          <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
          <li>Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21 DSGVO)</li>
        </ul>
        <p>
          Wenden Sie sich dazu an <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
        </p>
        <p>
          Sie haben außerdem das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren. Zuständig ist:
          <br />
          {SUPERVISORY_AUTHORITY.name}
          <br />
          {SUPERVISORY_AUTHORITY.address} ({SUPERVISORY_AUTHORITY.postal})
          <br />
          Telefon: {SUPERVISORY_AUTHORITY.phone} ·{" "}
          <a href={SUPERVISORY_AUTHORITY.website} target="_blank" rel="noopener noreferrer">{SUPERVISORY_AUTHORITY.website.replace("https://", "")}</a>
        </p>

        <h2>11. Datensicherheit</h2>
        <p>
          Die Übertragung erfolgt verschlüsselt (HTTPS). Passwörter werden nur als Hashwert gespeichert. Wir passen
          unsere technischen und organisatorischen Maßnahmen fortlaufend dem Stand der Technik an.
        </p>
      </div>
    </div>
  );
}
