import {VideoGalerie} from '~/components/reusables/VideoGalerie';
import {GALERIE_SEITEN} from '~/components/reusables/video-galerie-daten';
import videoGalerieStyles from '~/styles/video-galerie.css?url';
import elinaBewegungStyles from '~/styles/elina-bewegung.css?url';

/*
 * /pages/video-galerie-vorschau — Vorschau der Sektion „Video-Galerie /
 * Stimmen-Karussell“ (Elina, EL-20261108-a7401ffd). Seit EL-20261223-26558a51
 * zeigt sie je geplanter Shop-Seite die passende Galerie untereinander, DE und
 * US. Eingebaut wird erst nach Elinas GO je Seite.
 *
 * DUNKEL wie die anderen B-Seiten: nirgends verlinkt, nicht im Menü, nicht in der
 * Sitemap. noindex, nofollow als Doppelgate (Meta-robots + X-Robots-Tag), kein
 * canonical, kein Open Graph.
 *
 * Rückbau: diese Datei löschen; ohne Aufrufer stört der Baustein nicht.
 */
export function links() {
  return [
    {rel: 'stylesheet', href: videoGalerieStyles},
    {rel: 'stylesheet', href: elinaBewegungStyles},
  ];
}

/** @type {MetaFunction} */
export const meta = () => [
  {title: 'Video-Galerie Vorschau | Qi Blanco'},
  {name: 'robots', content: 'noindex,nofollow'},
];

/** @type {HeadersFunction} */
export const headers = () => ({'X-Robots-Tag': 'noindex, nofollow'});

export default function VideoGalerieVorschau() {
  return (
    <div className="vg-vorschau">
      <h1 className="vg-vorschau__kopf">Vorschau: Video-Galerien je Seite</h1>
      {GALERIE_SEITEN.map((s) => (
        <div key={s.id} className="vg-vorschau__seite" id={s.id}>
          <p className="vg-vorschau__ort">{s.seite}</p>
          <VideoGalerie
            kopf={s.kopf}
            kacheln={s.kacheln}
            sprache={s.sprache}
            kennung={`galerie-${s.id}`}
          />
        </div>
      ))}
    </div>
  );
}
