/**
 * Mediathek im Partnerbereich (/account/partner): Booklets, Leitfäden, Briefings.
 * Job 20261226-partnerbereich-mediathek-abschnitt-auf-qiblanco-com (Elina 23.12.2026).
 *
 * WOHER DIE INHALTE KOMMEN: aus gemeinsam.mediathek des Datendienstes, und dort steht
 * nur, was Elina im Dashboard freigegeben hat. In diesem Repo steht keiner der Texte.
 *
 * Nur reine Funktionen ohne Hydrogen-Kontext, damit die Proben auf dem Server denselben
 * Code gegen den echten Dienst fahren (partnerbereich/pruefungen/probe_partnerbereich_naht.py, N7).
 *
 * RÜCKWEG ohne Deploy: PB_MEDIATHEK=off -> der Abschnitt fällt weg, jedes PDF antwortet 404.
 */
export const MATERIAL_API = 'https://partner.65-108-150-121.sslip.io/v1/bereich';
export const LINK_PLATZHALTER = '[dein Link]';

const KENNUNG = /^[a-z0-9-]{3,60}$/;
const GRUPPEN = [
  {gruppe: 'booklet', titel: 'Booklets'},
  {gruppe: 'leitfaden', titel: 'Leitfäden'},
  {gruppe: 'briefing', titel: 'Briefings'},
];
const MELDUNG = {
  401: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.',
  404: 'Dieses PDF gibt es nicht mehr.',
  429: 'Zu viele Versuche in kurzer Zeit. Bitte versuch es in ein paar Minuten noch einmal.',
  503: 'Das PDF ist gerade nicht erreichbar. Versuch es in ein paar Minuten noch einmal.',
};

/** Die Stücke je Gruppe in fester Reihenfolge; leer, solange nichts freigegeben ist. */
export function mediathekGruppen(mediathek) {
  const {status, "stuecke": alle} = mediathek || {};
  if (status !== 'ok' || !alle) return [];
  return GRUPPEN.map((g) => ({
    ...g,
    eintraege: alle.filter((s) => s.gruppe === g.gruppe),
  })).filter((g) => g.eintraege.length);
}

/** Der persönliche Produktlink des Partners, sonst sein allgemeiner Link, sonst null. */
export function linkFuerProdukt(konten, produkt) {
  const alle = konten || [];
  const produktlink = alle
    .flatMap((k) => k.links || [])
    .find((l) => l.name === produkt && l.link);
  return produktlink?.link || alle.find((k) => k.link)?.link || null;
}

/** Text mit dem Link des Partners; ohne Link bleibt der Platzhalter stehen. */
export function textMitLink(text, link) {
  return link ? (text || '').replaceAll(LINK_PLATZHALTER, link) : text;
}

function meldung(status) {
  return new Response(MELDUNG[status], {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}

/**
 * Ein PDF der Mediathek als Download. Das Kundentoken geht nur serverseitig an den
 * Dienst; der prüft es bei Shopify und gibt nur Freigegebenes an bestätigte Partner.
 * @param {{id: string, customerAccount: {isLoggedIn: () => Promise<boolean>, getAccessToken: () => Promise<string | undefined>},
 *   fetchImpl?: typeof fetch, url?: string}} p
 * @returns {Promise<Response>}
 */
export async function materialAntwort({id, customerAccount, fetchImpl = fetch, url = MATERIAL_API}) {
  try {
    const token = (await customerAccount.isLoggedIn()) ? await customerAccount.getAccessToken() : null;
    if (!token) return meldung(401);
    if (!KENNUNG.test(id || '')) return meldung(404);
    const antwort = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
        'User-Agent': 'qiblanco-storefront/partnerbereich',
      },
      body: JSON.stringify({datei: id}),
      signal: AbortSignal.timeout(20000),
    });
    if (antwort.status !== 200) {
      return meldung([401, 429].includes(antwort.status) ? antwort.status : 503);
    }
    const {partner, datei} = await antwort.json();
    if (partner === false || datei === null) return meldung(404);
    const bytes = Uint8Array.from(atob(datei.base64), (z) => z.charCodeAt(0));
    if (!bytes.length || bytes.length !== datei.groesse) return meldung(503);
    return new Response(bytes, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="${datei.name.replace(/[^\w.-]/g, '_')}"`,
        'Content-Type': 'application/pdf',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return meldung(503);
  }
}
