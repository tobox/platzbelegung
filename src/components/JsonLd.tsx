/** Strukturierte Daten (schema.org) für Suchmaschinen und KI-Assistenten */
export function JsonLd({ data }: { data: object }) {
  // "<" maskieren, damit Inhalte (z. B. Teamnamen) das Script-Tag nicht beenden können
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
