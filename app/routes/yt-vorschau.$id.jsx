import {istYoutubeId, VORSCHAU_DATEIEN} from '~/lib/youtube-einbettung';

/*
 * /yt-vorschau/<id>?datei=<maxresdefault|sddefault|hqdefault|mqdefault>
 *
 * Das Vorschaubild eines YouTube-Videos von GLEICHER Herkunft
 * (Auftrag einwilligung-scanner-20261023T144303Z-s02, 2026-11-03).
 *
 * WARUM: Die Video-Fassade lud ihr Poster von i.ytimg.com. Das ist eine
 * Anfrage an Google vor jeder Wahl im Einwilligungshinweis, auf 18 Seiten
 * gemessen. Diese Route holt das Bild am Server und liefert es aus. Der
 * Browser des Besuchers spricht nur mit qiblanco.com. Beim Abruf am Server
 * reisen weder Cookies noch die Adresse des Besuchers mit.
 *
 * KEIN OFFENER PROXY: nur eine Kennung nach ^[A-Za-z0-9_-]{11}$ und nur
 * die vier Dateinamen aus VORSCHAU_DATEIEN, das Ziel ist fest i.ytimg.com.
 * Alles andere ergibt 404.
 *
 * KOSTEN (Variantenvergleich im RESULT des Auftrags): je Bild und Edge
 * höchstens ein Abruf je TTL über den Hauscache `caches.open('hydrogen')`,
 * dasselbe Muster wie googleRating.server.js. Der Browser hält das Bild
 * eine Woche (`Cache-Control: public`).
 *
 * FEHLT DAS BILD BEI YOUTUBE (maxresdefault gibt es nicht zu jedem Video),
 * steigt die Route selbst ab: maxresdefault → sddefault → hqdefault
 * (Job 20261211-folge-de-shop-100vw-ueberlauf-und-yt-vorschau-rueckfall).
 * Vorher antwortete sie 404 und verliess sich darauf, dass die Fassade auf
 * das `error`-Ereignis des Bildes eine Stufe absteigt. Das trug nicht überall:
 * ein Bild, das vor der Hydration scheitert, meldet sein `error` an niemanden,
 * und Einbettungen ohne die Fassade haben gar keinen Abstieg. Das Layout- und
 * Sprach-Tor fand am 11.12.2026 auf /pages/vitamine-mineralien ein fehlendes
 * Vorschaubild (BJIlBNu89GA: maxresdefault 404, hqdefault 200).
 * Jetzt liefert die Route das beste vorhandene Bild der Kette ab der
 * erfragten Stufe, legt es unter der erfragten Adresse in den Hauscache und
 * nennt die gelieferte Datei im Kopf `X-QB-Vorschau-Datei`. 404 gibt es nur
 * noch, wenn YouTube keine Stufe der Kette hat. Der Abstieg der Fassade bleibt
 * als zweite Sicherung stehen.
 */

const TTL_S = 60 * 60 * 24 * 7;
const FEHLT_TTL_S = 60 * 60;
const MAX_BYTES = 2 * 1024 * 1024;

/* Abstiegskette je erfragter Datei: die erfragte Stufe zuerst, dann die
 * kleineren. hqdefault gibt es zu jedem Video; mqdefault (320x180) ist eine
 * eigene Kachelgröße und steigt nicht weiter ab. */
const ABSTIEG = {
  maxresdefault: ['maxresdefault', 'sddefault', 'hqdefault'],
  sddefault: ['sddefault', 'hqdefault'],
  hqdefault: ['hqdefault'],
  mqdefault: ['mqdefault'],
};

/**
 * Holt eine Datei bei YouTube.
 * @returns {Promise<{rumpf: ArrayBuffer, typ: string} | 'fehlt' | 'stoerung'>}
 */
async function holeVonYoutube(id, datei) {
  let antwort;
  try {
    antwort = await fetch(`https://i.ytimg.com/vi/${id}/${datei}.jpg`, {
      headers: {Accept: 'image/jpeg,image/*'},
    });
  } catch {
    return 'stoerung';
  }
  if (antwort.status === 404) return 'fehlt';
  if (!antwort.ok) return 'stoerung';
  const typ = antwort.headers.get('Content-Type') || 'image/jpeg';
  if (!/^image\/(jpeg|webp)\b/.test(typ)) return 'stoerung';
  const rumpf = await antwort.arrayBuffer();
  if (!rumpf.byteLength || rumpf.byteLength > MAX_BYTES) return 'stoerung';
  return {rumpf, typ};
}

function fehlt(status = 404) {
  return new Response(null, {
    status,
    headers: {'Cache-Control': `public, max-age=${FEHLT_TTL_S}`},
  });
}

function bild(rumpf, typ, herkunft, datei) {
  const headers = {
    'Content-Type': typ,
    'Cache-Control': `public, max-age=${TTL_S}, stale-while-revalidate=86400`,
    'X-Content-Type-Options': 'nosniff',
    'X-QB-Vorschau': herkunft,
  };
  if (datei) headers['X-QB-Vorschau-Datei'] = datei;
  return new Response(rumpf, {status: 200, headers});
}

/** @param {import('react-router').LoaderFunctionArgs} args */
export async function loader({params, request, context}) {
  const id = params.id || '';
  const datei = new URL(request.url).searchParams.get('datei') || 'hqdefault';
  if (!istYoutubeId(id) || !VORSCHAU_DATEIEN.includes(datei)) return fehlt();

  /* Fester Schlüssel ohne Fremd-Parameter: ein angehängter Cache-Brecher
   * erzeugt keinen zweiten Abruf bei YouTube. */
  const schluessel = new Request(`https://yt-vorschau.intern/${id}/${datei}`);
  let cache = null;
  try {
    if (typeof caches !== 'undefined') {
      cache = await caches.open('hydrogen');
      const treffer = await cache.match(schluessel);
      if (treffer) {
        return bild(
          treffer.body,
          treffer.headers.get('Content-Type') || 'image/jpeg',
          'cache',
          treffer.headers.get('X-QB-Vorschau-Datei') || datei,
        );
      }
    }
  } catch {
    /* Cache nicht verfügbar: dann direkt abrufen */
  }

  /* Abstieg: die erste Stufe, die YouTube hat, gewinnt. Eine Störung
   * (Netz, 5xx, falscher Typ) ist kein „fehlt“: dann wird nicht still eine
   * kleinere Stufe ausgeliefert und unter der erfragten Adresse eine Woche
   * lang festgehalten, sondern 502 gemeldet (der nächste Abruf versucht es neu). */
  let gefunden = null;
  for (const stufe of ABSTIEG[datei]) {
    const erg = await holeVonYoutube(id, stufe);
    if (erg === 'stoerung') return fehlt(502);
    if (erg === 'fehlt') continue;
    gefunden = {...erg, stufe};
    break;
  }
  if (!gefunden) return fehlt();
  const {rumpf, typ, stufe} = gefunden;

  if (cache) {
    try {
      const ablage = cache.put(
        schluessel,
        new Response(rumpf.slice(0), {
          headers: {
            'Content-Type': typ,
            'Cache-Control': `max-age=${TTL_S}`,
            'X-QB-Vorschau-Datei': stufe,
          },
        }),
      );
      if (context?.waitUntil) context.waitUntil(ablage);
      else await ablage;
    } catch {
      /* Ablage gescheitert: nächster Abruf holt erneut */
    }
  }
  return bild(rumpf, typ, 'quelle', stufe);
}
