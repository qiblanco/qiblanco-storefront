/**
 * Nächster freier Termin der Produktberatung für den Hinweis unter dem
 * Kaufbereich von /products/qione-2-pro und /products/qibracelet (Hypothese
 * GS-196 der Geschäftssteuerung, Auftrag zs-produktberatung-buchungen-20270102).
 *
 * Die Kaufseite wartet NIE auf den Buchungs-Endpunkt: der Loader gibt das
 * Versprechen unaufgelöst weiter (Streaming), ein Versuch mit 1500 ms Frist,
 * jeder Ausfall ergibt null, dann steht im Hinweis „Termin wählen“ ohne Datum.
 * Fünf Minuten im Cache, damit nicht jeder Aufruf den Endpunkt fragt; ein
 * inzwischen vergebener Termin ist auf der Beratungsseite einfach nicht gewählt.
 * Auch ein Ausfall liegt eine Minute im Cache, sonst wartete jeder Aufruf die
 * volle Frist erneut ab.
 */
import {
  ENDPUNKT_FRIST_MS,
  terminAusAntwort,
} from '~/components/product-pages/naechster-termin';
import {
  holeJson,
  istMessfixtur,
  messfixturTermine,
  termineBrauchbar,
} from '~/lib/produktberatung-abruf.server';
import {basis} from '~/routes/pages.produktberatung';

const CACHE_S = 300;
const AUSFALL_CACHE_S = 60;
const OHNE_TERMIN = {termine: [], buchung_moeglich: false};

/** @returns {Promise<{slot: string, text: string}|null>} wirft nie */
export async function ladeNaechstenTermin({request, context}) {
  try {
    if (istMessfixtur(request)) {
      const f = messfixturTermine();
      return terminAusAntwort(
        {termine: f.termine, buchung_moeglich: f.buchungMoeglich},
        new Date(f.jetzt),
      );
    }
    const url = `${basis(context)}/api/termine`;
    const schluessel = new Request(`https://qpx.internal/naechster-termin?u=${encodeURIComponent(url)}`);
    const cache =
      typeof caches === 'undefined' ? null : await caches.open('hydrogen').catch(() => null);
    const treffer = cache ? await cache.match(schluessel).catch(() => null) : null;
    if (treffer) return terminAusAntwort(await treffer.json(), new Date());

    const r = await holeJson(
      url,
      {headers: {Accept: 'application/json', 'X-PB-Versuch': '1'}},
      ENDPUNKT_FRIST_MS,
    );
    const brauchbar = termineBrauchbar(r);
    const antwort = brauchbar ? r.body : OHNE_TERMIN;
    if (cache) {
      const ablage = cache
        .put(
          schluessel,
          new Response(JSON.stringify(antwort), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': `public, max-age=${brauchbar ? CACHE_S : AUSFALL_CACHE_S}`,
            },
          }),
        )
        .catch(() => {});
      context?.waitUntil?.(ablage);
    }
    return terminAusAntwort(antwort, new Date());
  } catch {
    return null;
  }
}
