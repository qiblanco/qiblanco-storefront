import {useEffect, useRef, useState} from 'react';
import {useMatches} from 'react-router';
import {istBfFunnelSeite} from '~/components/black-friday-2026/bf-funnel';
import {Analytics} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {DealGalerie, useBfDealSeite} from '~/components/black-friday-2026/DealGalerie';
import {bfDeal, bfOhneKettePreis} from '~/components/black-friday-2026/bf-deals-daten';
import {useAside} from '~/components/Aside';
import {bruttoAnzeige} from '~/lib/markt-pricing';
import {useMarktLand} from '~/lib/markt-land';
import {betragText} from '~/lib/betrag-text';
// ® klein hochgestellt wie auf /products/qi-alpha (EIN Maß im Haus, reusables/MarkeR.jsx)
import {MarkeR, mitMarkeR} from '~/components/reusables/MarkeR';
import {Produkt360Video} from '~/components/reusables/Produkt360Video';
import {ImgixVideo} from '~/components/reusables/ImgixVideo';
import {Schlussleiste} from '~/components/reusables/Schlussleiste';
import {LinkPerMail} from '~/components/reusables/LinkPerMail';
import {WiederLieferbar, useWiederLieferbarAn} from '~/components/reusables/WiederLieferbar';
import {ERSATZBILD_360} from '~/components/reusables/video360-ersatzbild';
import {PRODUCT_VARIANT_FRAGMENT} from '~/lib/qioneProductQuery';
import {
  auswahlAngebot,
  bezahlOptionen,
  boxKacheln,
  galerieMitOhneKette,
  kettenKacheln,
  laengenAttribut,
  laengenKacheln,
  mitOhneKette,
  nurOhneKette,
  lieferbarWunsch,
  mitBreite,
  mitRate,
  schrittAbschnitt,
  startLaenge,
  startWahl,
  stufenWahl,
  stufenWerte,
  variantenOptionen,
  varianteZurWahl,
  warenkorbZeilen,
  zusammenfassung,
} from './alpha-vorlage-logik';

export {kettenKacheln};

/* Galerie-Hauptbild: Breitenstufen bis zum CDN-Master (2048/2056 px), damit
   Tablets mit dpr 2 nicht hochskalieren (Gate 12 bild-aufloesung). sizes folgt
   der im Testserver gemessenen Fläche je Format (31.10.2026: 328…868 px =
   100vw - 32 unter 1024, 551 px bei 1024, 653 px ab 1232 = (1200 - 32 - 48)
   * 7/12, Raster in the-alpha-produkt.css). Dieselbe Rechnung gilt für
   AlphaVorlage.jsx und TheAlphaShop.jsx, beide stehen auf .tas-raster-seite. */
const GALERIE_BREITEN = [600, 900, 1200, 1600, 2048];
const GALERIE_SIZES =
  '(min-width: 1232px) 654px, (min-width: 1024px) calc((100vw - 80px) * 0.584), calc(100vw - 32px)';

/*
 * PRODUKT-KONFIGURATOR NACH DER QI-ALPHA-KAUFSEITE (Christian 27.10.2026, Z2:
 * „dieses shopdesing auf die Verkaufseiten von qione 2 pro, qihome udn
 * qibralcet … von der Farbe her aber in gold statt rot ton“; Grossjob
 * 20261027-GROSSJOB-apple-konfigurator-qione-qihome-qibracelet-ab, s05,
 * KONZEPT §3). Ausgebaut aus Elinas Alpha-Vorlage (EL-20261027-c05a2273,
 * Dauerregel: Standard für alle Produktseiten, live je Seite nach ihrem GO).
 *
 * EIN GERÜST, DATEN JE PRODUKT: diese Datei kennt kein Produkt. Was eine Seite
 * zeigt, steht in <handle>-alpha-daten.js (Schnittstelle: claude-jobs/<grossjob>/
 * s05/SCHNITTSTELLE.md); Preise, Varianten und Lieferbarkeit nur aus Shopify.
 * Die reinen Regeln (Optionen, Raten, Zusammenfassung, Box) stehen in
 * alpha-vorlage-logik.js und sind ohne Build getestet.
 *
 * AUFBAU wie /products/qi-alpha, Schritt für Schritt untereinander:
 *   1 schwarzes Band mit dem 360-Grad-Loop (Poster zuerst, nie Schwarz)
 *   2 Produktkopf: Overline, Modus, Name®, Claim, Kurzzeile, drei Kernpunkte
 *     mit ruhig bewegten Zeichen in Gold, Preis allein (Apple-Muster, kein
 *     Preisanker), Herkunft
 *   3 Variante (nur wenn Shopify eine echte Wahl führt, z. B. Größe)
 *   4 Kette (nur wenn die Daten sie verlangen)
 *   5 Bezahlart: direkt oder in Raten, Monatsbetrag live aus der Auswahl
 *     (Gerät + Kette, Christian 29.10.2026 Z3)
 *   6 Zusammenfassung mit EINEM Kaufknopf; mobil wiederholt ihn die
 *     Schlussleiste, sobald er nach oben weggescrollt ist (reusables/
 *     Schlussleiste.jsx, 30.10.2026: am Seitenende ein aktiver Kaufknopf)
 *   7 What's in the Box: nur Bilder mit Bildunterschrift, keine Liste
 *   8 Slots: Faktenkacheln, 20-Tage-Element, Vergleich, Wissen, Stimmen, FAQ
 * Keine Seriennummer-Auswahl (Christian Z5). Akzent ist das Hausgold aus
 * qb-tokens.css (--qb-akzent), kein zweiter Goldton.
 *
 * MESSUNG OHNE EIGENEN PIXEL: die Wurzel trägt data-konfigurator="<handle>",
 * jeder Schritt data-konfigurator-schritt="<name>" und data-section=
 * "konfig-<name>". Die cookielose Zählung (public/qiblanco-qpx-basis.js) zählt
 * damit „Schritt gesehen“ und jeden Klick im Schritt; ViewContent kommt aus
 * <Analytics.ProductView>, AddToCart als Cart-Event. Kein neuer Identitäts-Key.
 *
 * WARENKORB: Gerät (gewählte Variante aus PRODUCT_QUERY, trägt product.handle)
 * zuerst, die Kette als eigene Zeile derselben LinesAdd-Aktion. Partnercodes
 * hängen am Warenkorb (lib/partnercode.server.js).
 */

/** Ketten-Abfrage: Stahlkette und (vorbereitet) Goldkette, je fail-soft. */
export function kettenQuery({gold}) {
  return `#graphql
  query AlphaVorlageKetten(
    $country: CountryCode
    $language: LanguageCode
    $stahl: String!
    ${gold ? '$gold: String!' : ''}
  ) @inContext(country: $country, language: $language) {
    stahl: product(handle: $stahl) { ...AlphaVorlageKette }
    ${gold ? 'gold: product(handle: $gold) { ...AlphaVorlageKette }' : ''}
  }
  fragment AlphaVorlageKette on Product {
    id
    handle
    title
    variants(first: 50) {
      nodes {
        ...ProductVariant
      }
    }
  }
  ${PRODUCT_VARIANT_FRAGMENT}
`;
}

/**
 * Lädt die Ketten für die Daten einer Seite; null ohne Kette oder bei Fehler
 * (dann entfällt nur der Schritt, der Kauf des Geräts bleibt heil).
 */
export async function ladeAlphaKetten(storefront, daten) {
  // KETTE: Kette als Zusatz (Geräteseiten); KETTE_IM_SET: die Kette liegt
  // bei, gefragt ist nur ihre Länge (s13-r3, Angebot QiOne® 2 Pro + Necklace).
  const stahl = daten?.KETTE?.handle ?? daten?.KETTE_IM_SET?.handle;
  if (!stahl) return null;
  const gold = Boolean(daten.KETTE?.handle && daten.KETTE_GOLD?.sichtbar);
  try {
    return await storefront.query(kettenQuery({gold}), {
      // PREIS FRISCH (Kettenpreis im Konfigurator): ohne `cache` CacheDefault =
      // SWR 24 h. Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s12-r2.
      cache: storefront.CacheShort(),
      variables: {
        stahl,
        ...(gold ? {gold: daten.KETTE_GOLD.handle} : {}),
      },
    });
  } catch {
    return null;
  }
}

/**
 * @param {{
 *   product: object,
 *   daten: object,
 *   ketten?: object|null,
 *   slots?: {vergleich?: import('react').ReactNode, tragen?: import('react').ReactNode,
 *            wissen?: import('react').ReactNode,
 *            stimmen?: import('react').ReactNode, faq?: import('react').ReactNode},
 *   vertrauen?: import('react').ReactNode,
 *   videoKachel?: import('react').ReactNode,
 *   nachKauf?: import('react').ReactNode,
 * }} props
 */
export function AlphaVorlage({
  product,
  daten,
  ketten = null,
  slots = {},
  vertrauen = null,
  videoKachel = null,
  // Direkt unter der Zusammenfassung mit dem Kaufknopf (GS-196: Beratungs-Hinweis).
  nachKauf = null,
  // Vorschau eines Entwurfs: Shopify nimmt ihn noch nicht in den Warenkorb.
  kaufErstNachFreigabe = false,
}) {
  const {PRODUKT, BAND, VARIANTE, KETTE, KETTE_GOLD, BEZAHLART, ZUSAMMENFASSUNG, BOX} =
    daten;
  // Optional (s13-r3): Kette liegt im Set bei, der Kunde wählt nur die Länge.
  const KETTE_IM_SET = daten.KETTE_IM_SET ?? null;
  const land = useMarktLand();
  const {open} = useAside();
  const handle = product.handle;

  const optionen = variantenOptionen(product);
  const STUFEN = VARIANTE?.stufen ?? null;
  const [wahl, setWahl] = useState(() => ({...startWahl(product), ...(VARIANTE?.start ?? {})}));
  const variante = varianteZurWahl(product, wahl);
  const waehrung =
    variante?.price?.currencyCode ||
    product.selectedOrFirstAvailableVariant?.price?.currencyCode ||
    'EUR';

  const bilder = (product?.images?.nodes ?? []).filter(
    (b) => !VARIANTE?.bildZurWahl || VARIANTE.bildZurWahl(b, wahl),
  );
  // Gilt für die Wahl der ersten Stufe (Liefertext, Zusammenfassung, Warenkorb).
  const stufeEins = STUFEN?.[0]?.werte?.[wahl[STUFEN?.[0]?.option]] ?? null;
  const band = bandQuelle(BAND);
  const [bild, setBild] = useState(0);

  const kacheln = KETTE
    ? [
        ...kettenKacheln(ketten?.stahl, 'stahl', KETTE),
        ...(KETTE_GOLD?.sichtbar ? kettenKacheln(ketten?.gold, 'gold', KETTE_GOLD) : []),
      ]
    : [];
  const [ketteWahl, setKetteWahl] = useState(null);
  const kette = kacheln.find((k) => k.schluessel === ketteWahl) ?? null;
  /*
   * MATERIAL-AUSWAHL (Christian 29.11.2026, Nachtrag 2: „beim G1 2 Pro … kann
   * man doch das Material oben auswählen, also genauso wie beim G-Alpha …
   * mit Baumwollband ist Standard. Dann als zweites ist eben mit
   * Chirurgenstahl und dann mit ethisches Vollgold. Und da steht dann schon
   * wie gewohnt ab“). Nur wo die Datenstelle KETTE.materialAuswahl setzt:
   * erst drei Materialkarten (Band inklusive, Stahl und Gold mit „ab“ = die
   * günstigste lieferbare Länge aus Shopify), dann die Längen des gewählten
   * Metalls. Ohne das Feld bleibt der Ketten-Schritt wie bisher.
   */
  const MATERIAL = KETTE?.materialAuswahl ?? null;
  const material = MATERIAL ? (kette ? kette.art : 'band') : null;
  const materialKacheln = (art) => kacheln.filter((k) => k.art === art);
  const waehleMaterial = (art) => {
    if (art === 'band') return setKetteWahl(null);
    if (kette?.art === art) return;
    const reihe = materialKacheln(art);
    const vorwahl = reihe.find((k) => k.cm === MATERIAL?.vorwahlCm) ?? reihe[0] ?? null;
    setKetteWahl(vorwahl ? vorwahl.schluessel : null);
  };

  // BF-Funnel-Seite (Elina EL-20261112-5f5fab2e): ausverkaufte Kettenlängen
  // nicht zeigen, automatisch aus der Lieferbarkeit der Kettenvarianten. Gilt
  // nur, wo die Route das Merkmal bfFunnel trägt (istBfFunnelSeite).
  const bfFunnelSeite = istBfFunnelSeite(useMatches());
  const dealSeite = useBfDealSeite();
  // OHNE KETTE · MIT BAUMWOLLBAND (Christian 30.11.2026): auf der Deal-Seite eine
  // Karte mehr neben den Längen, immer lieferbar (QiOne® 2 Pro mit seinen
  // Baumwollbändern). Ist keine Länge mehr lieferbar, ist sie die Vorwahl.
  const dealDaten = dealSeite ? bfDeal(dealSeite.deal) : null;
  const OHNE_KETTE = KETTE_IM_SET && dealDaten?.ohneKette ? dealDaten.ohneKette : null;
  const laengen = KETTE_IM_SET
    ? mitOhneKette(
        laengenKacheln(ketten?.stahl, Object.keys(KETTE_IM_SET.zeilen ?? {}), {
          nurLieferbar: bfFunnelSeite,
        }),
        OHNE_KETTE,
      )
    : [];
  const [laengeWahl, setLaengeWahl] = useState(() =>
    startLaenge(laengen, KETTE_IM_SET?.vorwahl ?? null),
  );
  const laenge = laengen.find((l) => l.cm === laengeWahl && l.verfuegbar) ?? null;
  // Bei „Ohne Kette“ nennt die Seite keine Kette (Kopfzeile, Zusammenfassung);
  // ist keine Länge lieferbar, wird der Längen-Schritt zum Band-Schritt ohne
  // Maßband und Grenzregel (Challenger-Befund chm-20261130-15074b2c-r1).
  const ohneGewaehlt = Boolean(OHNE_KETTE && laenge?.ohne);
  const nurBand = Boolean(OHNE_KETTE?.schritt) && nurOhneKette(laengen);
  const kurzzeile = ohneGewaehlt && OHNE_KETTE.kurzzeile ? OHNE_KETTE.kurzzeile : PRODUKT.kurzzeile;
  const laengeSchritt = nurBand ? OHNE_KETTE.schritt : KETTE_IM_SET;
  // Überschrift und Kaufleiste am Knopf: bei „Ohne Kette“ ohne „+ Necklace“
  // (Challenger-Befund chm-20261130-15074b2c-r2), sonst der Name aus den Daten.
  const kopfName = ohneGewaehlt && OHNE_KETTE.produkt ? OHNE_KETTE.produkt : PRODUKT.name;
  // Galerie: bei „Ohne Kette“ eröffnet sie mit dem Gerät ohne Kette, derselbe Schalter
  // wie Überschrift und Kaufleiste (Challenger-Befund chm-20261130-15074b2c-r3).
  const galerie = galerieMitOhneKette(bilder, ohneGewaehlt ? OHNE_KETTE.galerieBild : null);
  const grossesBild = galerie[bild] ?? galerie[0];

  const preis = (money, h) =>
    money ? bruttoAnzeige(money.amount, h, money.currencyCode, land) : 0;
  const dealPreis = preis(variante?.price, handle);
  const dealStreich = streichPreis(variante, dealPreis, preis, handle);
  const ohnePreis = OHNE_KETTE ? bfOhneKettePreis(dealDaten, dealPreis, dealStreich, waehrung) : null;
  const hauptPreis = laenge?.ohne ? ohnePreis.preis : dealPreis;
  const streich = laenge?.ohne ? ohnePreis.streich : dealStreich;
  const laengeName = (l) => (l?.ohne ? OHNE_KETTE.name : KETTE_IM_SET.name(l.cm));
  const kettenPreis = (k) =>
    preis(k.variante.price, k.art === 'gold' ? KETTE_GOLD.handle : KETTE.handle);

  // Raten aus der ganzen Auswahl, nicht nur aus dem Gerät: mit Kette stand
  // die Zeile „12 × … € im Monat“ still beim Gerätepreis (Christian
  // 29.10.2026 Z3: „bleibt … stehen“). Dieselbe Summe wie die Zusammenfassung.
  const angebot = auswahlAngebot({
    hauptPreis,
    kettePreis: kette ? kettenPreis(kette) : 0,
    waehrung,
    land,
  });
  const zahlOptionen = bezahlOptionen(BEZAHLART?.optionen, angebot);
  const [zahlart, setZahlart] = useState('direkt');
  const art = zahlOptionen.some((o) => o.id === zahlart) ? zahlart : 'direkt';
  const summe = zusammenfassung({
    name: laenge
      ? `${ohneGewaehlt && OHNE_KETTE.produkt ? OHNE_KETTE.produkt : PRODUKT.name} · ${laengeName(laenge)}`
      : PRODUKT.name,
    variante,
    varianteName: anzeigeName(VARIANTE, variante?.title),
    hauptPreis,
    kette,
    kettePreis: kette ? kettenPreis(kette) : 0,
    zahlart: art,
    waehrung,
    land,
  });
  const linien = warenkorbZeilen(
    variante,
    kette,
    stufeEins?.zeilenAttribute ?? laengenAttribut(laenge?.cm),
    {ohneKette: Boolean(laenge?.ohne)},
  );
  // Kette im Set: ohne lieferbare Länge kein Kauf (nie eine Länge versprechen,
  // die nicht da ist).
  const kaufbar = linien.length > 0 && (!laengen.length || Boolean(laenge));
  // „Benachrichtige mich, wenn wieder lieferbar“ (Job 20261109-wiederlieferbar-
  // in-alphavorlage): erst wenn der Weg das Formular zeigt, wird eine
  // ausverkaufte Karte wählbar. Bei Weg 'aus' bleibt alles wie vorher.
  const vormerken = useWiederLieferbarAn();
  const wunsch = lieferbarWunsch(variante, laengen, laengeWahl);
  const kettenBilder =
    kette?.art === 'gold' && KETTE_GOLD?.bilder ? KETTE_GOLD.bilder : KETTE?.bilder ?? [];
  const setBilder = KETTE_IM_SET?.bilder ?? [];
  const boxBilder = boxKacheln(BOX?.kacheln);
  // Festes Box-Bild (BF-Deal-Seiten, EL-20261128-e9f6b23e) vor der Bildnummer.
  const boxBild = BOX?.bildFest ?? bilder[BOX?.bild ?? 0] ?? null;
  // Zusammenfassung: bei „Ohne Kette“ das Gerät allein (Box-Bild), nicht das Set mit Kette.
  const summeBild = ohneGewaehlt && boxBild ? boxBild : bilder[0] ?? null;
  const erster = STUFEN
    ? STUFEN[0].name
    : optionen.length
    ? 'variante'
    : laengen.length
      ? 'laenge'
      : kacheln.length
        ? 'kette'
        : 'bezahlart';
  const seite = useRef(null);
  // Was der obere Knopf in den Warenkorb legt (Kettenlänge oder Größe), damit niemand blind kauft.
  const wahlText = laenge
    ? laengeName(laenge)
    : optionen.length
      ? anzeigeName(VARIANTE, variante?.title)
      : null;
  // Der eine Kaufknopf: in der Zusammenfassung und, mobil nach ihr, in der
  // Schlussleiste (dieselben Zeilen, dieselbe Beschriftung).
  const kaufknopf = (
    <AddToCartButton
      disabled={!kaufbar || kaufErstNachFreigabe}
      onClick={() => open('cart')}
      lines={linien}
    >
      {kaufErstNachFreigabe
        ? 'Vorschau: kaufbar nach Freigabe'
        : kaufbar
        ? ZUSAMMENFASSUNG.knopf
        : 'Ausverkauft'}
    </AddToCartButton>
  );

  return (
    <div
      ref={seite}
      className="tas-seite av-seite"
      data-konfigurator={handle}
      data-alpha-vorlage={handle}
    >
      {/* BAND OBEN, EIGENER ABSCHNITT wie der Qi-Alpha-Endstand (#1068,
          Christian 28.10.2026 Z16 zur Qi Alpha; hier Z34 „der obere Bereich
          sehr, sehr, sehr ähnlich“): Desktop 360-Grad-Bühne so groß wie das
          Galeriebild, Text daneben; Handy untereinander, Text zuerst. Die
          Galerie darunter zeigt nur Bilder. Seit s08 (vorher stand das Band
          im Galeriefeld). */}
      {band ? (
        <section
          className="tas-licht av-licht"
          aria-labelledby={BAND.titel ? 'av-licht-titel' : undefined}
          data-tas-licht=""
          data-konfigurator-schritt="band"
          data-section={schrittAbschnitt('band')}
        >
          <div className="tas-licht-raster">
            <div className="tas-licht-buehne av-licht-buehne" data-tas-band="">
              <BandVideo band={band} />
            </div>
            {BAND.titel || BAND.unter ? (
              <div className="tas-licht-text">
                {/* <p>, keine Überschrift: die erste Überschrift bleibt das h1. */}
                {BAND.titel ? (
                  <p id="av-licht-titel" className="tas-band-titel">
                    {mitMarkeR(BAND.titel)}
                  </p>
                ) : null}
                {BAND.unter ? <p className="tas-band-unter">{mitMarkeR(BAND.unter)}</p> : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="tas-raster-seite">
        <div className="tas-galerie" data-tas-galerie="">
          <div className="tas-galerie-fest">
            {grossesBild ? (
              <div className="tas-galerie-haupt">
                <img
                  key={grossesBild.url}
                  className="tas-bild tas-blende"
                  src={mitBreite(grossesBild.url, 1200)}
                  srcSet={GALERIE_BREITEN.map((w) => `${mitBreite(grossesBild.url, w)} ${w}w`).join(', ')}
                  sizes={GALERIE_SIZES}
                  alt={grossesBild.altText || product.title}
                  width="1200"
                  height="1200"
                />
              </div>
            ) : null}
            <div className="tas-daumen" role="group" aria-label="Ansichten">
              {galerie.map((b, i) => (
                <button
                  key={b.url}
                  type="button"
                  className="tas-daumen-knopf"
                  aria-pressed={bild === i}
                  aria-label={b.altText || `${product.title}, Ansicht ${i + 1}`}
                  onClick={() => setBild(i)}
                >
                  <img
                    src={mitBreite(b.url, 160)}
                    alt=""
                    role="presentation"
                    width="80"
                    height="80"
                    loading="lazy"
                  />
                </button>
              ))}
              {videoKachel}
            </div>
          </div>
        </div>

        <div className="tas-auswahl">
          {/* Produktkopf in der Folge der Qi-Alpha-Seite. Kein Knopf im Kopf:
              gekauft wird im Konfigurator direkt darunter (Shop-Regel: kein
              zweiter Kaufknopf). */}
          <section
            className="tas-produkt"
            aria-labelledby="av-name"
            data-tas-kopf=""
            data-konfigurator-schritt="kopf"
            data-section={schrittAbschnitt('kopf')}
          >
            {PRODUKT.overline ? <p className="av-overline">{PRODUKT.overline}</p> : null}
            {PRODUKT.modus ? <p className="av-modus">{PRODUKT.modus}</p> : null}
            <h1 id="av-name" className="tas-name">
              <MarkeR text={kopfName} />
            </h1>
            {PRODUKT.claim ? <p className="tas-claim">{PRODUKT.claim}</p> : null}
            {kurzzeile ? <p className="tas-edition">{mitMarkeR(kurzzeile)}</p> : null}
            <ul className="tas-punkte">
              {PRODUKT.punkte.map((p) => (
                <li key={p.text} className="tas-punkt">
                  <Zeichen art={p.zeichen} />
                  <span>{mitMarkeR(p.text)}</span>
                </li>
              ))}
            </ul>
            {/* Optional (QiOne® 2 Pro, s06): Textlink zum Vergleich weiter unten,
                Kundenfrage Nr. 1. Ein Link, kein zweiter Knopf im Kopf. */}
            {PRODUKT.vergleichLink?.href ? (
              <p className="av-vergleich-link">
                <a href={PRODUKT.vergleichLink.href} data-av-vergleich-link="">
                  {mitMarkeR(PRODUKT.vergleichLink.text)}
                </a>
              </p>
            ) : null}
            {/* PREIS ALLEIN, wie Apple und die Qi-Alpha-Kaufseite (.tas-preiszeile):
                kein Preisanker, keine Sterne, keine Nutzerzahl, kein Schild.
                Christian 29.10.2026 Z2: „das passt nich mehr hin … dauerhaft
                löaschen“; Shop-Regel S6_apple_ohne_preisanker hält es fest. */}
            {variante?.price ? (
              <p className="tas-preiszeile av-preiszeile" data-qb-preis="">
                {/* Mit Streichpreis: Preis links fett rot, Streichpreis rechts schwarz
                    (Christian 29.11.2026, wie die Kaufleiste; alpha-vorlage.css). */}
                <span
                  className={`tas-preis${streich ? ' av-preis--angebot' : ''}`}
                  data-tas-preis=""
                  data-av-preis=""
                >
                  {betragText(hauptPreis, waehrung)}
                </span>
                {streich ? (
                  <s className="av-streichpreis" data-av-streichpreis="">
                    {betragText(streich, waehrung)}
                  </s>
                ) : null}
              </p>
            ) : null}
            {/* BF-Deal-Seite (Elina EL-20261112-5c71f6ff): „In den Warenkorb“ direkt nach dem Preis,
                zusätzlich zum Knopf unten und zur Kaufleiste; dieselben Zeilen wie unten. */}
            {dealSeite && variante?.price ? (
              <div className="av-kauf-oben" data-bf-kauf-oben="">
                {kaufknopf}
                {wahlText ? <p className="av-kauf-oben__wahl">Auswahl: {wahlText}</p> : null}
              </div>
            ) : null}
            {stufeEins?.liefertext ? (
              <p className="tas-edition" data-av-lieferbar="">
                {stufeEins.liefertext}
              </p>
            ) : null}
            <p className="tas-herkunft">
              {PRODUKT.herkunft.map((z) => (
                <span key={z}>{z} </span>
              ))}
            </p>
          </section>

          {(STUFEN ?? []).map((stufe, i) => {
            const vorherige = STUFEN.slice(0, i).map((x) => x.option);
            // Reihenfolge der Daten (Längen kurz nach lang), nicht die Anlage-Folge in Shopify.
            const reihe = Object.keys(stufe.werte ?? {});
            const werte = stufenWerte(product, stufe.option, wahl, vorherige).sort(
              (a, b) => reihe.indexOf(a.name) - reihe.indexOf(b.name),
            );
            // Karte der ersten Stufe: „ab“-Preis über alle Längen dieses Materials.
            const preiseJe = (w) =>
              stufenWerte(product, STUFEN[1]?.option, {[stufe.option]: w.name}, [stufe.option]).map(
                (x) => preis(x.variante.price, handle),
              );
            return (
              <Schritt
                key={stufe.name}
                name={stufe.name}
                erster={erster === stufe.name}
                auszeichnung={stufe.auszeichnung}
                titel={stufe.titel}
              >
                {stufe.anleitung ? <p className="av-anleitung">{stufe.anleitung}</p> : null}
                <div className="tas-karten" role="radiogroup" aria-label={stufe.option}>
                  {werte.map((w) => {
                    const einzeln = stufe.werte?.[w.name] ?? {};
                    const alle = i === 0 ? preiseJe(w) : [];
                    return (
                      <Karte
                        key={w.name}
                        an={wahl[stufe.option] === w.name}
                        aus={!w.verfuegbar}
                        vormerkbar={vormerken}
                        onClick={() => setWahl(stufenWahl(product, STUFEN, wahl, stufe.option, w.name))}
                        titel={einzeln.name ?? w.name}
                        preis={
                          i === 0
                            ? `${new Set(alle).size > 1 ? 'ab ' : ''}${betragText(Math.min(...alle), waehrung)}`
                            : betragText(preis(w.variante.price, handle), waehrung)
                        }
                        text={einzeln.zeile ?? null}
                        data={{'data-av-variante': w.name}}
                      />
                    );
                  })}
                </div>
                {stufe.grenzregel ? (
                  <p className="av-grenzregel" data-av-grenzregel="">
                    {stufe.grenzregel}
                  </p>
                ) : null}
              </Schritt>
            );
          })}

          {optionen.length && !STUFEN ? (
            <Schritt
              name="variante"
              erster={erster === 'variante'}
              auszeichnung={VARIANTE?.auszeichnung ?? optionen[0].name}
              titel={VARIANTE?.titel}
            >
              {VARIANTE?.anleitung ? <p className="av-anleitung">{VARIANTE.anleitung}</p> : null}
              {optionen.map((o) => (
                <div
                  key={o.name}
                  className="tas-karten av-karten--drei"
                  role="radiogroup"
                  aria-label={o.name}
                >
                  {o.werte.map((w) => (
                    <Karte
                      key={w.name}
                      an={wahl[o.name] === w.name}
                      aus={!w.verfuegbar}
                      vormerkbar={vormerken}
                      onClick={() => setWahl({...wahl, [o.name]: w.name})}
                      titel={anzeigeName(VARIANTE, w.name)}
                      text={
                        w.verfuegbar
                          ? VARIANTE?.zeilen?.[w.name] ?? null
                          : [VARIANTE?.zeilen?.[w.name], 'Ausverkauft'].filter(Boolean).join(' · ')
                      }
                      data={{'data-av-variante': w.name}}
                    />
                  ))}
                </div>
              ))}
              {VARIANTE?.grenzregel ? (
                <p className="av-grenzregel" data-av-grenzregel="">
                  {VARIANTE.grenzregel}
                </p>
              ) : null}
              {VARIANTE?.anpassen ? <p className="tas-klein">{VARIANTE.anpassen}</p> : null}
            </Schritt>
          ) : null}

          {laengen.length ? (
            <Schritt
              name="laenge"
              erster={erster === 'laenge'}
              auszeichnung={laengeSchritt.auszeichnung}
              titel={laengeSchritt.titel}
            >
              {KETTE_IM_SET.anleitung && !nurBand ? (
                <p className="av-anleitung">{mitMarkeR(KETTE_IM_SET.anleitung)}</p>
              ) : null}
              <div
                className="tas-karten av-karten--drei"
                role="radiogroup"
                aria-label={laengeSchritt.auszeichnung}
              >
                {laengen.map((l) => (
                  <Karte
                    key={l.schluessel}
                    an={laengeWahl === l.cm && (l.verfuegbar || vormerken)}
                    aus={!l.verfuegbar}
                    vormerkbar={vormerken}
                    onClick={() => setLaengeWahl(l.cm)}
                    titel={l.ohne ? OHNE_KETTE.titel : `${l.cm} cm`}
                    text={
                      l.ohne
                        ? `Mit Baumwollband · ${betragText(dealPreis - ohnePreis.preis, waehrung)} günstiger`
                        : l.verfuegbar
                        ? KETTE_IM_SET.zeilen?.[l.cm] ?? null
                        : [KETTE_IM_SET.zeilen?.[l.cm], 'Ausverkauft'].filter(Boolean).join(' · ')
                    }
                    data={{'data-av-laenge': String(l.cm)}}
                  />
                ))}
              </div>
              {KETTE_IM_SET.grenzregel && !nurBand ? (
                <p className="av-grenzregel" data-av-grenzregel="">
                  {KETTE_IM_SET.grenzregel}
                </p>
              ) : null}
            </Schritt>
          ) : null}

          {kacheln.length && MATERIAL ? (
            <Schritt
              name="kette"
              erster={erster === 'kette'}
              auszeichnung={MATERIAL.auszeichnung}
              titel={MATERIAL.titel}
            >
              {MATERIAL.zeile ? <p className="av-anleitung">{mitMarkeR(MATERIAL.zeile)}</p> : null}
              <div
                className="tas-karten"
                role="radiogroup"
                aria-label={MATERIAL.auszeichnung}
                data-av-material-auswahl=""
              >
                <Karte
                  an={material === 'band'}
                  onClick={() => waehleMaterial('band')}
                  titel={MATERIAL.band.titel}
                  text={MATERIAL.band.text}
                  preis={MATERIAL.band.preis}
                  data={{'data-av-material': 'band'}}
                />
                {['stahl', 'gold'].map((art) => {
                  const reihe = materialKacheln(art);
                  if (!reihe.length) return null;
                  const ab = Math.min(...reihe.map((k) => kettenPreis(k)));
                  return (
                    <Karte
                      key={art}
                      an={material === art}
                      onClick={() => waehleMaterial(art)}
                      titel={MATERIAL[art].titel}
                      text={
                        typeof MATERIAL[art].text === 'function'
                          ? MATERIAL[art].text(reihe.map((k) => k.cm))
                          : MATERIAL[art].text
                      }
                      preis={`ab ${betragText(ab, waehrung)}`}
                      data={{'data-av-material': art}}
                    />
                  );
                })}
              </div>
              {material && material !== 'band' ? (
                <>
                  <p className="av-anleitung" data-av-laenge-titel="">
                    {MATERIAL.laengeTitel}
                  </p>
                  <div
                    className="tas-karten"
                    role="radiogroup"
                    aria-label={MATERIAL.laengeTitel}
                  >
                    {materialKacheln(material).map((k) => (
                      <Karte
                        key={k.schluessel}
                        an={kette?.schluessel === k.schluessel}
                        onClick={() => setKetteWahl(k.schluessel)}
                        titel={`${k.cm} cm`}
                        preis={betragText(kettenPreis(k), waehrung)}
                        data={{'data-av-kette': k.schluessel}}
                      />
                    ))}
                  </div>
                  {MATERIAL.hinweis ? (
                    <p className="av-grenzregel" data-av-kette-lieferung="">
                      {mitMarkeR(MATERIAL.hinweis)}
                    </p>
                  ) : null}
                </>
              ) : null}
              {material === 'band' && MATERIAL.band.bild ? (
                <div className="tas-bildpaar">
                  <figure className="tas-kette-bild av-kette-bild">
                    <img
                      src={mitBreite(MATERIAL.band.bild.url, 900)}
                      alt={MATERIAL.band.bild.alt}
                      width="900"
                      height="900"
                      loading="lazy"
                    />
                  </figure>
                </div>
              ) : null}
              {material !== 'band' && kettenBilder.length ? (
                <div className="tas-bildpaar">
                  {kettenBilder.map((b) => (
                    <figure key={b.url} className="tas-kette-bild av-kette-bild">
                      <img
                        src={mitBreite(b.url, 900)}
                        alt={b.alt}
                        width="900"
                        height="900"
                        loading="lazy"
                      />
                    </figure>
                  ))}
                </div>
              ) : null}
            </Schritt>
          ) : null}

          {kacheln.length && !MATERIAL ? (
            <Schritt
              name="kette"
              erster={erster === 'kette'}
              auszeichnung={KETTE.auszeichnung}
              titel={KETTE.titel}
            >
              {KETTE.zeile ? <p className="av-anleitung">{mitMarkeR(KETTE.zeile)}</p> : null}
              <div className="tas-karten" role="radiogroup" aria-label={KETTE.auszeichnung}>
                <Karte
                  an={!kette}
                  onClick={() => setKetteWahl(null)}
                  titel={KETTE.ohne.titel}
                  text={KETTE.ohne.text}
                  preis={betragText(0, waehrung)}
                  data={{'data-av-kette': 'ohne'}}
                />
                {kacheln.map((k) => (
                  <Karte
                    key={k.schluessel}
                    an={kette?.schluessel === k.schluessel}
                    onClick={() => setKetteWahl(k.schluessel)}
                    titel={k.name}
                    preis={betragText(kettenPreis(k), waehrung)}
                    data={{'data-av-kette': k.schluessel}}
                  />
                ))}
              </div>
              {kettenBilder.length ? (
                <div className="tas-bildpaar">
                  {kettenBilder.map((b) => (
                    <figure key={b.url} className="tas-kette-bild av-kette-bild">
                      <img
                        src={mitBreite(b.url, 900)}
                        alt={b.alt}
                        width="900"
                        height="900"
                        loading="lazy"
                      />
                    </figure>
                  ))}
                </div>
              ) : null}
            </Schritt>
          ) : null}

          {BEZAHLART ? (
            <Schritt
              name="bezahlart"
              erster={erster === 'bezahlart'}
              auszeichnung={BEZAHLART.auszeichnung}
              // Ohne Ratenangebot (Markt nicht DE, unter 500 €) kein Raten-Titel:
              // titelDirekt oder gar keiner, nie ein Versprechen ohne Angebot.
              titel={angebot ? BEZAHLART.titel : BEZAHLART.titelDirekt}
            >
              <div
                className={`tas-karten${zahlOptionen.length > 2 ? ' av-karten--drei' : ''}`}
                role="radiogroup"
                aria-label={BEZAHLART.auszeichnung}
              >
                {zahlOptionen.map((o) => (
                  <Karte
                    key={o.id}
                    an={art === o.id}
                    onClick={() => setZahlart(o.id)}
                    titel={o.titel}
                    text={o.zeile}
                    data={{'data-av-zahlart': o.id}}
                  />
                ))}
              </div>
              {angebot && art !== 'direkt' && BEZAHLART.hinweis ? (
                <p className="tas-klein" data-av-raten="" aria-live="polite">
                  {mitRate(BEZAHLART.hinweis, angebot)}
                </p>
              ) : null}
            </Schritt>
          ) : null}
        </div>
      </div>

      <section
        className="tas-summe"
        aria-labelledby="av-summe-titel"
        data-tas-zusammenfassung=""
        data-konfigurator-schritt="zusammenfassung"
        data-section={schrittAbschnitt('zusammenfassung')}
      >
        <div className="tas-summe-kopf">
          <h2 id="av-summe-titel" className="tas-summe-titel">
            {mitMarkeR(
              ohneGewaehlt && OHNE_KETTE.summeTitel ? OHNE_KETTE.summeTitel : ZUSAMMENFASSUNG.auszeichnung,
            )}{' '}
            {ZUSAMMENFASSUNG.titel ? (
              <span className="tas-titel-rest tas-summe-unter">
                {mitMarkeR(ZUSAMMENFASSUNG.titel)}
              </span>
            ) : null}
          </h2>
          {summeBild ? (
            <img
              className="tas-summe-bild"
              src={mitBreite(summeBild.url, 480)}
              alt={summeBild.altText || product.title}
              width="240"
              height="240"
              loading="lazy"
            />
          ) : null}
        </div>
        <div className="tas-summe-zeilen">
          <dl className="tas-posten">
            {summe.posten.map((p) => (
              <div key={p.schluessel}>
                <dt>
                  <MarkeR text={p.name} />
                </dt>
                <dd>{betragText(p.betrag, waehrung)}</dd>
              </div>
            ))}
            <div className="tas-posten-summe">
              <dt>Summe</dt>
              <dd data-av-summe="">{betragText(summe.summe, waehrung)}</dd>
            </div>
            {summe.rate ? (
              <div className="tas-posten-teil" data-av-summe-rate="">
                <dt>{ZUSAMMENFASSUNG.rateName ?? 'Monatlich'}</dt>
                <dd>
                  {summe.rate.anzahl} × {summe.rate.text}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="tas-summe-kasse">
          <ul className="tas-versand">
            {(stufeEins?.zusammenfassung ?? ZUSAMMENFASSUNG.zeilen ?? []).map((z) => (
              <li key={z}>{mitMarkeR(z)}</li>
            ))}
          </ul>
          <div className="tas-kaufknopf av-kaufknopf">{kaufknopf}</div>
          {/* „Benachrichtige mich, wenn wieder lieferbar“ wie in ProductForm.jsx:
              EINMAL unter dem Hauptknopf, nicht in der Schlussleiste. Rendert
              nichts, solange die Wahl lieferbar ist oder /w den Weg 'aus' meldet. */}
          <WiederLieferbar variantId={wunsch.variantId} ausverkauft={wunsch.ausverkauft} />
          {ZUSAMMENFASSUNG.ruecknahme ? (
            <p className="tas-klein">{mitMarkeR(ZUSAMMENFASSUNG.ruecknahme)}</p>
          ) : null}
          {vertrauen}
          {/* „Link per E-Mail schicken“, nur im Instagram-/Facebook-Browser
              (CJ-Großjob 20260930 s06), wie unter dem Kaufknopf in
              ProductForm.jsx. Fehlte hier seit dem Konfigurator (#1083,
              29.10.2026); rtbefund-buendel-worker-pool-h56001d-20261027 s03.
              Höchstens einmal je Seite: die Schlussleiste wiederholt den
              Kaufknopf, nicht dieses Formular. */}
          <LinkPerMail art="seite" />
        </div>
      </section>

      {nachKauf}

      {/* BF-Deal-Galerie (Elina EL-20261111-aff06215): unter dem Warenkorb-Bereich,
          über „What's in the Box“. Rendert nur auf einer BF-Deal-Seite (Kontext). */}
      <DealGalerie />

      {BOX ? (
        <section
          className="tas-box av-box"
          aria-labelledby="av-box-titel"
          data-av-box=""
          data-konfigurator-schritt="box"
          data-section={schrittAbschnitt('box')}
        >
          <h2 id="av-box-titel" className="tas-box-titel">
            {BOX.titel}
          </h2>
          <div className="tas-box-flaeche">
            {boxBild ? (
              <figure className="tas-box-teil">
                <img
                  src={mitBreite(boxBild.url, 600)}
                  alt={boxBild.altText || product.title}
                  width="300"
                  height="300"
                  loading="lazy"
                />
                <figcaption data-av-box-haupt="">
                  <MarkeR text={BOX.haupt ?? PRODUKT.name} />
                </figcaption>
              </figure>
            ) : null}
            {/* Weitere Teile als Bild mit Bildunterschrift (QiOne® 2 Pro: das
                Baumwollband). Keine Liste darunter, wie beim QiBracelet®
                (Christian 29.10.2026 Z1). */}
            {boxBilder.map((t) => (
              <figure key={t.name} className="tas-box-teil" data-av-box-teil={t.schluessel}>
                <img
                  src={mitBreite(t.bild.url, 600)}
                  alt={t.bild.alt}
                  width="300"
                  height="300"
                  loading="lazy"
                />
                <figcaption>
                  <MarkeR text={t.name} />
                </figcaption>
              </figure>
            ))}
            {laenge?.ohne ? (
              <figure className="tas-box-teil" data-av-box-teil="baumwollband">
                <img
                  src={mitBreite(OHNE_KETTE.boxBild.url, 600)}
                  alt={OHNE_KETTE.boxBild.alt}
                  width="300"
                  height="300"
                  loading="lazy"
                />
                <figcaption data-av-box-kette="">{OHNE_KETTE.box}</figcaption>
              </figure>
            ) : null}
            {laenge && !laenge.ohne && setBilder[0] ? (
              <figure className="tas-box-teil">
                <img
                  src={mitBreite(setBilder[0].url, 600)}
                  alt={setBilder[0].alt}
                  width="300"
                  height="300"
                  loading="lazy"
                />
                <figcaption data-av-box-kette="">{KETTE_IM_SET.box(laenge.cm)}</figcaption>
              </figure>
            ) : null}
            {kette && kettenBilder[0] ? (
              <figure className="tas-box-teil">
                <img
                  src={mitBreite(kettenBilder[0].url, 600)}
                  alt={kettenBilder[0].alt}
                  width="300"
                  height="300"
                  loading="lazy"
                />
                <figcaption data-av-box-kette="">{kette.box}</figcaption>
              </figure>
            ) : null}
          </div>
        </section>
      ) : null}

      <Slots daten={daten} slots={slots} />

      <Schlussleiste
        wurzel={seite}
        name={<MarkeR text={kopfName} />}
        betrag={betragText(summe.summe, waehrung)}
        streich={leistenStreich(summe.summe, streich, hauptPreis, waehrung)}
        abschnitt={schrittAbschnitt('schlussleiste')}
      >
        {kaufknopf}
      </Schlussleiste>

      <Analytics.ProductView
        data={{
          products: [
            {
              id: product.id,
              title: product.title,
              price: variante?.price?.amount || '0',
              vendor: product.vendor,
              variantId: variante?.id || '',
              variantTitle: variante?.title || '',
              quantity: 1,
            },
          ],
        }}
      />
    </div>
  );
}

/** Ein Konfigurator-Schritt: ein H2-Stil, Messanker je Schritt. */
function Schritt({name, erster = false, auszeichnung, titel = null, children}) {
  const id = `av-${name}-titel`;
  return (
    <section
      id={erster ? 'av-konfigurator' : undefined}
      className={erster ? 'tas-schritt tas-schritt--erster' : 'tas-schritt'}
      aria-labelledby={id}
      data-tas-schritt={name}
      data-konfigurator-schritt={name}
      data-section={schrittAbschnitt(name)}
    >
      <h2 id={id} className="tas-schritt-titel">
        <span className="tas-auszeichnung">{mitMarkeR(auszeichnung)}</span>
        {titel ? (
          <>
            {' '}
            <span className="tas-titel-rest">{mitMarkeR(titel)}</span>
          </>
        ) : null}
      </h2>
      {children}
    </section>
  );
}

/*
 * Slots unter der Box, feste Reihenfolge (KONZEPT §3.8): Faktenkacheln,
 * 20-Tage-Element, Vergleich, Tragen (optional), Wissen, Stimmen, FAQ. Datengetrieben, wo die
 * Daten den Block tragen (FAKTEN, RISIKOFREI, STIMMEN, FAQ); Vergleich und
 * Wissen sind Bausteine, die die Route hereingibt (z. B. AmazonStil). Ein
 * leerer Slot rendert nichts.
 */
function Slots({daten, slots}) {
  const {FAKTEN, RISIKOFREI, STIMMEN, FAQ} = daten;
  return (
    <>
      {FAKTEN?.kacheln?.length ? (
        <SlotHuelle name="fakten" titel={FAKTEN.ueberschrift}>
          <ul className="av-kacheln">
            {FAKTEN.kacheln.map((k) => (
              <li key={`${k.zahl}-${k.satz}`} className="av-kachel">
                {k.icon ? <FaktZeichen art={k.icon} /> : null}
                <span className="av-kachel-zahl">{k.zahl}</span>
                {/* Optional (s06): Titel zwischen Zahl und Satz (s03 kacheln). */}
                {k.titel ? <span className="av-kachel-titel">{mitMarkeR(k.titel)}</span> : null}
                <span className="av-kachel-satz">
                  <MarkeR text={k.satz} />
                </span>
              </li>
            ))}
          </ul>
          {/* Vertrauenszeile (Christian 16.11.2026 17:20): Lebensdauer, Material,
              Stückzahl und Herkunft stehen nachgeordnet und klein unter den
              Wirkungskarten, statt selbst Karten zu sein. Optional je Seite. */}
          {FAKTEN.vertrauen?.zeilen?.length ? (
            <div className="av-vertrauen" data-av-vertrauen="">
              {FAKTEN.vertrauen.titel ? (
                <p className="av-vertrauen-titel">{mitMarkeR(FAKTEN.vertrauen.titel)}</p>
              ) : null}
              <ul className="av-vertrauen-liste">
                {FAKTEN.vertrauen.zeilen.map((z) => (
                  <li key={z.text} className="av-vertrauen-zeile">
                    {z.icon ? <FaktZeichen art={z.icon} /> : null}
                    <span>
                      <MarkeR text={z.text} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </SlotHuelle>
      ) : null}
      {RISIKOFREI?.zeile ? (
        <SlotHuelle name="risikofrei">
          <details className="av-risikofrei">
            <summary>
              <SymbolSchild />
              <span>{mitMarkeR(RISIKOFREI.zeile)}</span>
            </summary>
            {(RISIKOFREI.details ?? []).map((d) => (
              <p key={d}>{d}</p>
            ))}
            {RISIKOFREI.link?.href ? (
              <p>
                {RISIKOFREI.link.vor ? `${RISIKOFREI.link.vor} ` : null}
                <a href={RISIKOFREI.link.href}>{RISIKOFREI.link.text}</a>.
              </p>
            ) : null}
          </details>
        </SlotHuelle>
      ) : null}
      {slots.vergleich ? <SlotHuelle name="vergleich">{slots.vergleich}</SlotHuelle> : null}
      {/* Tragen (Z20, 19.11.2026): eigener Messanker konfig-tragen vor dem Wissen. Seit
          Christians Reihenfolge vom 16.11. („So sieht es an dir aus“, Zellvideos,
          Google-Bewertungen) standen diese drei im Wissen-Slot; konfig-wissen wurde so
          ein Block von über 3.000 px (Design-Rubrik: Sektions-Ausreißer). Getrennt trägt
          konfig-wissen wieder seinen Inhalt von vor dem 17.11. (Nutzen und Wissen), und
          die drei Bausteine stehen an derselben Stelle. Der Abstand bleibt gleich: die
          96 px unter den Bewertungen und die 64 px des nächsten Slots fallen zusammen.
          Ohne `tragen` rendert die Vorlage wie bisher. */}
      {slots.tragen ? <SlotHuelle name="tragen">{slots.tragen}</SlotHuelle> : null}
      {slots.wissen ? <SlotHuelle name="wissen">{slots.wissen}</SlotHuelle> : null}
      {slots.stimmen ? (
        <SlotHuelle name="stimmen">{slots.stimmen}</SlotHuelle>
      ) : STIMMEN?.stimmen?.length ? (
        <SlotHuelle name="stimmen" titel={STIMMEN.ueberschrift}>
          <ul className="av-stimmen">
            {STIMMEN.stimmen.map((s) => (
              <li key={s.text}>
                <blockquote>{s.text}</blockquote>
                {s.name ? <p className="tas-klein">{s.name}</p> : null}
              </li>
            ))}
          </ul>
        </SlotHuelle>
      ) : null}
      {slots.faq ? (
        <SlotHuelle name="faq">{slots.faq}</SlotHuelle>
      ) : FAQ?.fragen?.length ? (
        <SlotHuelle name="faq" titel={FAQ.ueberschrift}>
          <div className="av-faq">
            {FAQ.fragen.map((f) => (
              <details key={f.f}>
                <summary>{f.f}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </SlotHuelle>
      ) : null}
    </>
  );
}

function SlotHuelle({name, titel = null, children}) {
  return (
    <section
      className={`av-slot av-slot--${name}`}
      data-konfigurator-slot={name}
      data-section={schrittAbschnitt(name)}
    >
      {titel ? <h2 className="tas-box-titel">{mitMarkeR(titel)}</h2> : null}
      {children}
    </section>
  );
}

/**
 * Quelle der Bühne aus den Daten: ein eigener Loop (src + poster wie bei der
 * Qi Alpha) oder die vorhandene 360-Grad-Drehung je Produkt mit Ersatzbild.
 */
function bandQuelle(BAND) {
  if (!BAND) return null;
  if (BAND.loop?.src) return {art: 'loop', ...BAND.loop};
  const ersatz = BAND.drehung ? ERSATZBILD_360[BAND.drehung] : null;
  if (!ersatz) return null;
  return {art: BAND.drehung, poster: ersatz.bild, alt: ersatz.alt, ersatz, videoPath: BAND.videoPath};
}

/*
 * Die Bühne im Band. Poster zuerst, nie ein schwarzer Ladebildschirm: der
 * eigene Loop setzt das Poster, die 360-Drehungen bringen ihr Ersatzbild mit
 * (video360-ersatzbild.jsx), bis das Video wirklich läuft.
 */
/*
 * DIREKTE MP4 FÜR ALLE DREI DREHUNGEN (Elina EL-20261128-92e8f92c, BF 28.11.2026):
 * „alle Videos auf allen BF-Deal-Seiten … wie beim QiOne auf eine direkte
 * Shopify-Videodatei (mp4/H.264, stumm, autoplay, loop, playsinline)
 * umstellen“. QiHome und QiBracelet liefen bis dahin über <ImgixVideo>
 * (hls.js, Quelle erst nach der Hydration in Sichtweite, unter „Bewegung
 * reduzieren“ GAR KEINE Quelle: kein src, networkState 0, readyState 0 —
 * gemessen 28.11. in Chromium mit reduced_motion). <Produkt360Video> trägt
 * die mp4 schon im Server-HTML, genau wie die QiOne-Bühne.
 */
const DIREKTE_DREHUNGEN = new Set(['qione', 'qihome', 'qibracelet']);

function BandVideo({band}) {
  const dealSeite = useBfDealSeite();
  let medium;
  if (band.art === 'loop') medium = <BandLoop loop={band} />;
  else if (DIREKTE_DREHUNGEN.has(band.art)) {
    medium = <Produkt360Video className="av-band-video" drehung={band.art} />;
  } else medium = <ImgixVideo videoPath={band.videoPath} ersatz={band.ersatz} className="av-band-video" />;
  return dealSeite ? <BfDealTippStartet>{medium}</BfDealTippStartet> : medium;
}

/*
 * NUR AUF DEN BF-DEAL-SEITEN (Elina EL-20261111-aff06215): ein Tipp auf die
 * Bühne startet das Video im Rahmen dieser Geste. Gemessen 11.11.2026
 * (mobil-pruefstand, iOS Safari und iOS Chrome im Stromsparmodus, an der
 * Vorschau UND an der unveränderten Live-Seite 8kendiw34hd): play() ohne
 * Geste wird abgelehnt, der Film-Dekoder malt sein erstes Bild und steht,
 * und der erste Tipp startet nichts, weil der Gesten-Weg bei gezeigter
 * Leinwand aussetzt. Hier startet die erste Berührung das echte Video; sobald es läuft,
 * tritt die stehende Leinwand zurück. `display: contents` lässt das Layout
 * unberührt. Unter „Bewegung reduzieren“ startet nichts. Die normalen
 * Produktseiten bleiben unverändert (Befund dort an Christian gemeldet).
 */
function BfDealTippStartet({children}) {
  const huelleRef = useRef(null);
  useEffect(() => {
    const huelle = huelleRef.current;
    if (!huelle) return undefined;
    // Das Video ist Dekoration (aria-hidden), der Tipp ist eine Abkürzung für
    // Touch; darum ein nativer Listener statt eines Bedienelements.
    const starten = () => {
      const v = huelle.querySelector('video');
      if (!v || !v.paused) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
      const leinwandWeg = () => {
        const l = huelle.querySelector('canvas[data-qb-dekoder]');
        if (l) l.style.display = 'none';
      };
      v.addEventListener('playing', leinwandWeg, {once: true});
      try {
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        /* iOS wirft hier manchmal statt abzulehnen (WebKit-Bug 216887) */
      }
    };
    // Wie der Gesten-Weg von Produkt360Video: die erste Berührung irgendwo auf
    // der Seite zählt (auf iOS Chrome liegt über der Bühne eine Leiste, ein
    // Tipp auf das Video trifft dort nicht das Video). touchend und click
    // sind auf iOS Gesten, in denen play() erlaubt ist.
    const arten = ['touchend', 'click'];
    const an = {capture: true, passive: true};
    arten.forEach((t) => document.addEventListener(t, starten, an));
    return () => arten.forEach((t) => document.removeEventListener(t, starten, {capture: true}));
  }, []);
  return (
    <div ref={huelleRef} className="bf-deal-tipp" style={{display: 'contents'}}>
      {children}
    </div>
  );
}

/**
 * Anzeigename eines Variantenwerts: VARIANTE.namen bildet den Shopify-Wert auf
 * das ab, was der Kunde liest (QiBracelet: „S – 17“ -> „S“, EIN Maßsystem,
 * Repair 20261023-repair-qibracelet-groessenhilfe-eindeutig-machen). Ohne
 * Eintrag bleibt der Shopify-Wert stehen.
 */
function anzeigeName(VARIANTE, wert) {
  return VARIANTE?.namen?.[wert] ?? wert;
}

function BandLoop({loop}) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.pause();
  }, []);
  return (
    <video
      ref={ref}
      className="tas-band-loop"
      src={loop.src}
      poster={loop.poster}
      width="720"
      height="720"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-label={loop.alt}
      data-tas-loop=""
    />
  );
}

/** Auswahl-Karte im Alpha-Stil (gleiches Markup wie TheAlphaShop). */
// vormerkbar: eine ausverkaufte Karte bleibt wählbar (nur bei offenem Weg
// „wieder lieferbar“); sie trägt dann data-av-ausverkauft statt aria-disabled.
function Karte({
  an,
  aus = false,
  vormerkbar = false,
  onClick,
  titel,
  text = null,
  preis = null,
  data = {},
}) {
  const gesperrt = aus && !vormerkbar;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={an}
      aria-disabled={gesperrt || undefined}
      className="tas-karte"
      onClick={gesperrt ? undefined : onClick}
      data-av-ausverkauft={aus && vormerkbar ? '' : undefined}
      {...data}
    >
      <span className="tas-karte-kopf">
        <span className="tas-karte-titel">{titel}</span>
        {preis ? <span className="tas-karte-preis">{preis}</span> : null}
      </span>
      {text ? <span className="tas-karte-text">{text}</span> : null}
    </button>
  );
}

function SymbolSchild() {
  return (
    <svg
      className="av-symbol"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3 20 6v6c0 4.6-3.3 8-8 9-4.7-1-8-4.4-8-9V6z" />
      <path d="m8.5 12 2.4 2.4 4.6-4.8" />
    </svg>
  );
}

/*
 * Zeichen der Faktenkacheln (Shop-Regel: Icons statt nackter Listenpunkte),
 * gleiche Linie und Farbe wie die Kernpunkt-Zeichen, ohne Bewegung. Unbekannte
 * Art: kein Zeichen.
 */
const FAKT_PFADE = {
  // Lebensdauer (02.11.2026): Unendlich-Zeichen, ersetzt das Generationen-Zeichen.
  dauer: ['M16 16c-2.6-3.4-4.7-5-7-5a5 5 0 0 0 0 10c2.3 0 4.4-1.6 7-5s4.7-5 7-5a5 5 0 0 1 0 10c-2.3 0-4.4-1.6-7-5Z'],
  wellen: ['M4 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0', 'M4 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0', 'M4 24c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0'],
  material: ['M16 4 27 10v12l-11 6-11-6V10z', 'M5 10l11 6 11-6', 'M16 16v12'],
  handgelenk: ['M9 6c-2.5 2.6-4 6.2-4 10s1.5 7.4 4 10', 'M23 6c2.5 2.6 4 6.2 4 10s-1.5 7.4-4 10', 'M12.5 16h7'],
  bayern: ['M16 28s-9-7.6-9-15a9 9 0 0 1 18 0c0 7.4-9 15-9 15Z', 'M16 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'],
  // QiHome® Air (s07): Reichweite, Kraft, ohne Strom, Zuhause.
  radius: ['M16 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'M10.3 21.7a8 8 0 0 1 0-11.4', 'M21.7 10.3a8 8 0 0 1 0 11.4', 'M6.1 25.9a14 14 0 0 1 0-19.8', 'M25.9 6.1a14 14 0 0 1 0 19.8'],
  kraft: ['M18 3 7 18h8l-2 11 12-16h-8z'],
  'ohne-strom': ['M11 4v6', 'M21 4v6', 'M8 10h16v4a8 8 0 0 1-16 0z', 'M16 22v6', 'M5 27 27 5'],
  haus: ['M5 15.5 16 6l11 9.5', 'M8 13.5V26h16V13.5', 'M13.5 26v-6h5v6'],
  // Wirkung statt Lebensdauer (Christian 16.11.2026 17:20): Menschen ersetzt
  // das Handgelenk-Zeichen, das auf dem Handy wie „(-)“ aussah; Zelle, Wasser
  // und Studie tragen die Wirkungskarten.
  menschen: ['M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4 26c0-4.4 3.6-8 8-8s8 3.6 8 8', 'M21 6.6a4 4 0 0 1 0 7.4', 'M23 18.4c2.9 1.1 5 3.9 5 7.6'],
  zelle: ['M16 28c6.6 0 12-5.4 12-12S22.6 4 16 4 4 9.4 4 16s5.4 12 12 12Z', 'M17 19.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M9.5 11.5h.01', 'M10.5 21.5h.01', 'M22.5 22.5h.01'],
  wasser: ['M16 4s-9 9.6-9 15.5a9 9 0 0 0 18 0C25 13.6 16 4 16 4Z', 'M11.5 20.5c1.5 1.3 3 1.3 4.5 0s3-1.3 4.5 0'],
  studie: ['M9 4h10l6 6v18H9z', 'M19 4v6h6', 'M13 16h8', 'M13 20h8', 'M13 24h5'],
  neu: ['M16 4l2.6 7.4L26 14l-7.4 2.6L16 24l-2.6-7.4L6 14l7.4-2.6z', 'M25 22l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z'],
};

function FaktZeichen({art}) {
  const pfade = FAKT_PFADE[art];
  if (!pfade) return null;
  return (
    <svg
      className="av-fakt-zeichen"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-av-fakt-zeichen={art}
    >
      {pfade.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/*
 * Linien-Zeichen der drei Kernpunkte, in Gold (Christian Z4, Elina Punkt 4).
 * Gleiches Feld, gleiche Linie und dieselbe ruhige Bewegung wie die
 * Alpha-Zeichen (tas-zeichen-puls, ruht bei prefers-reduced-motion).
 */
function Zeichen({art}) {
  const gemeinsam = {
    className: `tas-zeichen av-zeichen av-zeichen--${art}`,
    viewBox: '0 0 32 32',
    width: 32,
    height: 32,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  };
  if (art === 'wachstum') {
    // Spross aus dem Boden: Stiel, zwei Blätter, oben ein Lichtpunkt.
    return (
      <svg {...gemeinsam}>
        <path d="M16 27.5V12.5" />
        <path d="M16 20c-1.2-5-5.2-7.4-10.5-7.2.2 5.2 4.2 8 10.5 7.2Z" />
        <path d="M16 16.5c1-5.2 5-8 10.5-8-.2 5.4-4.2 8.4-10.5 8Z" />
        <path d="M8 27.5h16" />
        <g className="tas-zeichen-puls">
          <path d="M16 3.5v4M11.8 5.2l1.4 2.4M20.2 5.2l-1.4 2.4" />
        </g>
      </svg>
    );
  }
  if (art === 'schutz') {
    // Schild mit Funkbögen, die außen abprallen.
    return (
      <svg {...gemeinsam}>
        <path d="M16 4.5 26 8v7.5c0 6-4.2 10.4-10 12-5.8-1.6-10-6-10-12V8z" />
        <g className="tas-zeichen-puls">
          <path d="M11.5 17.5a6.4 6.4 0 0 1 9 0" />
          <path d="M13.6 20.4a3.4 3.4 0 0 1 4.8 0" />
        </g>
        <circle cx="16" cy="23" r="0.6" fill="currentColor" />
      </svg>
    );
  }
  if (art === 'zuhause') {
    // Haus mit ruhig atmender Wärme darüber (QiHome® Air: Wohlfühlatmosphäre).
    return (
      <svg {...gemeinsam}>
        <path d="M5 15.5 16 6l11 9.5" />
        <path d="M8 13.5V26h16V13.5" />
        <path d="M13.5 26v-6h5v6" />
        <g className="tas-zeichen-puls">
          <path d="M22 3.5c1 1 1 2 0 3s-1 2 0 3" />
        </g>
      </svg>
    );
  }
  // Weitere Seiten (s13, z. B. die Kette): ein Kernpunkt darf ein Zeichen der
  // Faktenkacheln tragen (gleiche Linie, gleiche Farbe). Die drei Arten oben
  // und das Quantenfeld bleiben unverändert.
  if (art !== 'quantenfeld' && FAKT_PFADE[art]) {
    return (
      <svg {...gemeinsam}>
        {FAKT_PFADE[art].map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    );
  }
  // Quantenfeld: Kern mit zwei Bahnen und Feldpunkten.
  return (
    <svg {...gemeinsam}>
      <circle cx="16" cy="16" r="2.2" />
      <ellipse cx="16" cy="16" rx="11" ry="4.6" />
      <ellipse cx="16" cy="16" rx="11" ry="4.6" transform="rotate(60 16 16)" />
      <g className="tas-zeichen-puls">
        <circle cx="5" cy="6" r="0.6" fill="currentColor" />
        <circle cx="27" cy="26" r="0.6" fill="currentColor" />
        <circle cx="27" cy="6.5" r="0.6" fill="currentColor" />
      </g>
    </svg>
  );
}

export default AlphaVorlage;

/**
 * Streichpreis nur, wenn Shopify einen höheren Vergleichspreis führt
 * (compareAtPrice); sonst null. Dieselbe Umrechnung wie der Preis.
 */
function streichPreis(variante, hauptPreis, preis, handle) {
  const alt = variante?.compareAtPrice ? preis(variante.compareAtPrice, handle) : 0;
  return alt > hauptPreis ? alt : null;
}

/**
 * Streichpreis der Schlussleiste (Christian 29.11.2026): die Leiste zeigt die
 * Summe der Auswahl (Gerät + Kette). Gestrichen wird deshalb die Summe mit dem
 * Vergleichspreis des Geräts statt seines Preises; die Kette trägt keinen
 * Vergleichspreis und steht in beiden Beträgen gleich. Ohne Vergleichspreis null.
 */
function leistenStreich(summe, alt, hauptPreis, waehrung) {
  if (!alt || !(alt > hauptPreis)) return null;
  return betragText(summe + (alt - hauptPreis), waehrung);
}
