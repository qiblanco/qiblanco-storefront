import {useLoaderData} from 'react-router';
import {CourseLesson} from '~/components/kurse/CourseLesson';
import {appleSeiteFuerPfad, appleSeiteLaden} from '~/lib/apple-seiten';
import {KursApple} from '~/components/apple-seite/lp/KursApple';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {canonicalLink} from '~/lib/seo';
import {beschreibungTags} from '~/lib/seiten-beschreibung';
import {seitenSignale} from '~/lib/seiten-seo';
import {kursVideoSignale} from '~/lib/kurs-video-schema';

export const meta = ({data}) => {
  // TITEL (2026-09-26, AI-CEO-Entscheid seo:entscheidung:vorlage-titel-und-
  // beschreibungen-dach-20260908): 30-65 Zeichen, weil die Suchergebnis-Zeile
  // darunter Flaeche verschenkt und darueber abschneidet. Aussage vorn, Marke
  // hinten, keine Kurs-Nummerierung und keine Minutenangabe: beides sagt dem
  // Suchenden nicht, was er auf der Seite bekommt.
  // GEO R3 (2026-11-29, Job 20261128-geo-de-laenge-5-us-zwillinge-b): hoechstens
  // 60 Zeichen (seo-manager/geo/conf/seitenregeln.yaml R3), der US-Zwilling
  // /pages/detoxification folgt 1:1. Vorher (64): „Entgiftung: was Umweltgifte
  // mit deinem Körper machen | Qi Blanco“.
  const titel = 'Entgiftung: was Umweltgifte in deinem Körper tun | Qi Blanco';
  return [
    {title: titel},
    ...beschreibungTags('/pages/entgiftung', data?.page?.seo?.description),
    canonicalLink('/pages/entgiftung'),
    ...seitenSignale({
      pfad: '/pages/entgiftung',
      titel,
      beschreibung: data?.page?.seo?.description,
    }),
    // Das Lektionsvideo als VideoObject. Die Einbettungs-URL kommt aus
    // app/lib/kurs-video-schema.js und ist DIESELBE, die unten an
    // <CourseLesson videoEmbed=...> steht — dass die beiden nie
    // auseinanderlaufen, prüft test/kurs-video-schema.test.mjs Zeichen um
    // Zeichen, nicht diese Konvention.
    ...kursVideoSignale({
      pfad: '/pages/entgiftung',
      beschreibung: data?.page?.seo?.description,
    }),
  ];
};

export async function loader(args) {
  const deferredData = loadDeferredData(args);
  const criticalData = await loadCriticalData(args, 'entgiftung');
  // APPLE-FASSUNG (s07-r3): Schalter in app/lib/apple-seiten.js, aus = C unverändert.
  const appleSeite = appleSeiteLaden(args.context, appleSeiteFuerPfad('/pages/entgiftung'));
  return {...deferredData, ...criticalData, appleSeite};
}

async function loadCriticalData({context, request}, handle) {
  const [{page}] = await Promise.all([
    context.storefront.query(PAGE_QUERY, {variables: {handle}}),
  ]);
  if (!page) throw new Response('Not Found', {status: 404});
  redirectIfHandleIsLocalized(request, {handle, data: page});
  return {page};
}

function loadDeferredData() {
  return {};
}

export default function EntgiftungPage() {
  const {page, appleSeite} = useLoaderData();
  const lektion = (
    <CourseLesson
      title={page.title}
      body={page.body}
      courseTitle="Superhuman"
      courseTo="/pages/superhuman"
      videoEmbed="https://www.youtube.com/embed/oNwG0CB5PFQ?si=jNiXZR-A2Uow4RJ2"
      nextLesson={{label: 'Nächste Lektion', to: '/pages/mentales-setting'}}
    />
  );
  return appleSeite?.an ? <KursApple seite={appleSeite.seite}>{lektion}</KursApple> : lektion;
}

const PAGE_QUERY = `#graphql
  query Page(
    $language: LanguageCode,
    $country: CountryCode,
    $handle: String!
  ) @inContext(language: $language, country: $country) {
    page(handle: $handle) {
      handle
      id
      title
      body
      seo { description title }
    }
  }
`;
