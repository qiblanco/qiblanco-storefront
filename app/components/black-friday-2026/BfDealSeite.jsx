import {useMemo, useRef} from 'react';
import {AlphaVorlage} from '~/components/product-pages/AlphaVorlage';
import {mitPreis} from '~/components/product-pages/AngebotKonfigurator';
import {EuGewaehrleistungsHinweis} from '~/components/EuGewaehrleistungsLabel';
import {
  AlphaFaqMitRate,
  AlphaStimmen,
  AlphaWissen,
} from '~/components/product-pages/AlphaVorlageSlots';
import {Einsatz, QiOneNutzen, QiOneWeltrekord} from '~/components/black-friday-2026/BfOriginalBausteine';
import * as DATEN_8K from '~/components/product-pages/8kendiw34hd-alpha-daten';
import * as DATEN_PJDZ from '~/components/product-pages/pjdz538hgs0-alpha-daten';
import * as DATEN_QIONE from '~/components/product-pages/qione-2-pro-alpha-daten';
import * as DATEN_QIBRACELET from '~/components/product-pages/qibracelet-alpha-daten';
import * as DATEN_QIHOME from '~/components/product-pages/qihome-air-alpha-daten';
import {useMarktLand} from '~/lib/markt-land';
import {bruttoAnzeige} from '~/lib/markt-pricing';
import {betragText} from '~/lib/betrag-text';
import produktVorlageStyles from '~/styles/the-alpha-produkt.css?url';
import alphaVorlageStyles from '~/styles/alpha-vorlage.css?url';
import alphaSlotStyles from '~/styles/alpha-vorlage-slots.css?url';
import alphaQiOneStyles from '~/styles/alpha-qione.css?url';
import alphaAngebotStyles from '~/styles/alpha-angebot.css?url';
import wissenStyles from '~/styles/the-alpha-shop.css?url';
import faqStyles from '~/styles/the-alpha-faq.css?url';
import kaufleisteStyles from '~/styles/qb-kaufleiste.css?url';
// Instagram-Reihe im Stimmen-Slot (AlphaStimmen): ohne dieses Stylesheet stehen die Kacheln am Computer
// untereinander in voller Breite (gemessen 12.11.2026: Slot 14 875 px statt 532 px wie auf /products/qione-2-pro).
import igStyles from '~/styles/ig-testimonials.css?url';
import {BfDealRahmen} from '~/components/black-friday-2026/DealGalerie';
import {datenStudienNeutral} from '~/components/black-friday-2026/bf-kachel-neutral';
import {bfDeal, bfFestBild, bfSectionBilderSetzen} from '~/components/black-friday-2026/bf-deals-daten';
import {useBfDealSeite} from '~/components/black-friday-2026/DealGalerie';
import {nurOhneKetteLieferbar, ohneKetteWeg} from '~/components/product-pages/alpha-vorlage-logik';
import {
  BfSchlussBanner,
  ohneDartsch,
  useBfFunnelLinks,
} from '~/components/black-friday-2026/BfDealAnhang';

/** „What's in the Box“ mit festem Produktfoto statt des Gold-Bilds der Galerie (EL-20261128-e9f6b23e). */
function mitBoxBild(daten, basis) {
  const bild = bfFestBild({basis}, 'box');
  return daten?.BOX && bild ? {...daten, BOX: {...daten.BOX, bildFest: bild}} : daten;
}

/*
 * BF-DEAL-SEITE in der Alpha-Fassung (Elina EL-20261111-aff06215): dieselbe
 * Seite wie das Basisprodukt, im BfDealKontext. Der Kontext macht den
 * Kaufknopf zum Warenkorb-Link und setzt die Deal-Galerie unter die
 * Zusammenfassung. Preise kommen schon gesetzt aus dem Loader
 * (bf-deal-seite.server.js).
 *
 * ÜBERZEUGUNGS-SECTIONS (Elina EL-20261112-452cdd56, präzisiert in -f4a91091
 * und -600b5d42): Was oben auf der Deal-Seite steht, bleibt (Kopf, Wahl,
 * Bezahlart, Zusammenfassung mit Kaufknopf, Galerie der anderen Deals, Box).
 * Darunter stehen die Sections der normalen Seite des HAUPTPRODUKTS in ihrer
 * Reihenfolge, mit denselben Bausteinen und denselben Daten, damit eine
 * Änderung am Original hier mitkommt:
 *   2x QiOne 2 Pro, QiOne 2 Pro + Necklace  -> /products/qione-2-pro (nur diese Seite)
 *   QiBracelet                               -> /products/qibracelet
 *   QiHome Air                               -> /products/qihome-air
 * Nicht übernommen: Kaufbereich und Preise des Originals und der
 * Gerätevergleich (er nennt die normalen Preise und führt auf die normalen
 * Seiten). Vor den Fragen steht der Schluss-Banner. Links in den Sections
 * führen nicht zurück in den Shop (useBfFunnelLinks), Studientexte ohne
 * Personennamen (ohneDartsch, EL-20261112-0a9978b4).
 */
// Studien-Kacheln ohne Personen- und Institutsnamen, als unsere Studien (Elina EL-20261112-0a9978b4).
const ANGEBOT = {'8kendiw34hd': datenStudienNeutral(DATEN_8K), pjdz538hgs0: datenStudienNeutral(DATEN_PJDZ)};
const PRODUKT_DATEN = {
  qibracelet: datenStudienNeutral(DATEN_QIBRACELET),
  'qihome-air': datenStudienNeutral(DATEN_QIHOME),
};
const IG_PRODUKT = {qibracelet: 'QiBracelet'};
// Überschrift der Instagram-Reihe nur auf den Deal-Seiten (Elina EL-20261113-f005fbd5, ausgetauscht durch
// EL-20261119-d6f93d00: „Wertvolle Kundenerfahrungen“, US „Valuable customer experiences“); die normalen
// Produktseiten behalten „Auf Instagram.“ aus ihren Daten.
const BF_IG_UEBERSCHRIFT = 'Wertvolle Kundenerfahrungen';

export function BfDealAlpha({seite, product, ketten}) {
  const wurzel = useRef(null);
  useBfFunnelLinks(wurzel);
  return (
    <BfDealRahmen seite={seite}>
      <div ref={wurzel} className="bf-deal-inhalt">
        {ANGEBOT[seite.basis] ? (
          <BfDealAngebot product={product} ketten={ketten} daten={ANGEBOT[seite.basis]} basis={seite.basis} />
        ) : (
          <BfDealProdukt
            product={product}
            ketten={ketten}
            basis={seite.basis}
            daten={PRODUKT_DATEN[seite.basis]}
          />
        )}
      </div>
    </BfDealRahmen>
  );
}

/** Einträge einer Liste ohne Doppelte (erster gewinnt). */
function einmal(liste, schluessel) {
  const gesehen = new Set();
  return (liste ?? []).filter((x) => {
    const k = schluessel(x);
    if (gesehen.has(k)) return false;
    gesehen.add(k);
    return true;
  });
}

/*
 * Gleiche Frage = gleiche ersten zwei Wörter und gleiches letztes Wort
 * („Kann ich das Paket zurückgeben …?“ und „Kann ich ihn zurückgeben …?“).
 * So bleibt die Paket-Frage der Deal-Seite stehen, und die gleichlautende
 * Frage des Originals kommt nicht ein zweites Mal.
 */
function frageSchluessel(x) {
  const w = String(x?.f ?? '')
    .toLowerCase()
    .replace(/[®?.,:!]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return `${w.slice(0, 2).join(' ')}|${w[w.length - 1] ?? ''}`;
}

/*
 * Fragen des Originals, die seinen eigenen Preis nennen ({preis}, {rate…}),
 * passen nicht zum Deal-Preis und entfallen; die Deal-Seite hat ihre eigene
 * Preisfrage.
 */
function ohnePreisFragen(fragen) {
  return (fragen ?? []).filter((x) => !/\{(preis|rate)/.test(`${x.f} ${x.a}`));
}

function DealStile({qione = false}) {
  return (
    <>
      {/* wie auf der Originalseite zuerst geladen: spätere Deal-Stile gewinnen bei gleicher Spezifität */}
      <link rel="stylesheet" href={igStyles} />
      <link rel="stylesheet" href={produktVorlageStyles} />
      <link rel="stylesheet" href={alphaVorlageStyles} />
      <link rel="stylesheet" href={wissenStyles} />
      <link rel="stylesheet" href={faqStyles} />
      <link rel="stylesheet" href={alphaSlotStyles} />
      {qione ? <link rel="stylesheet" href={alphaQiOneStyles} /> : null}
      {qione ? <link rel="stylesheet" href={alphaAngebotStyles} /> : null}
      <link rel="stylesheet" href={kaufleisteStyles} />
    </>
  );
}

/** 2x QiOne 2 Pro / QiOne 2 Pro + Necklace: oben die Deal-Fassung, darunter die QiOne-2-Pro-Sections. */
function BfDealAngebot({product, ketten, daten, basis}) {
  const land = useMarktLand();
  const money = product?.selectedOrFirstAvailableVariant?.price;
  const preisText = money
    ? betragText(bruttoAnzeige(money.amount, product.handle, money.currencyCode, land), money.currencyCode)
    : null;
  // Nur „Ohne Kette“ lieferbar (Challenger-Befund chm-20261130-15074b2c-r2): Fragen, Wissen
  // und Kacheln, die eine Kette im Paket versprechen, fallen weg; der Schluss-Banner nennt
  // den QiOne® 2 Pro und den Preis der Wahl. Sonst bleibt alles wie vorher.
  const dealSeite = useBfDealSeite();
  const ohneKette = dealSeite ? bfDeal(dealSeite.deal)?.ohneKette ?? null : null;
  const nurBand = nurOhneKetteLieferbar(ketten?.stahl, daten?.KETTE_IM_SET, ohneKette);
  const weg = nurBand ? ohneKette.ausblenden ?? {} : {};
  const deal = useMemo(() => {
    const d = mitBoxBild(ohneDartsch(daten), basis);
    return weg.fakten?.length && d.FAKTEN
      ? {...d, FAKTEN: {...d.FAKTEN, kacheln: ohneKetteWeg(d.FAKTEN.kacheln, weg.fakten, 'satz')}}
      : d;
  }, [daten, basis, weg.fakten]);
  const original = useMemo(() => ohneDartsch(DATEN_QIONE), []);
  // Section-Bilder fest je Deal-Seite (EL-20261128-e9f6b23e): die Nummern der
  // QiOne-2-Pro-Sections zeigten in eine fremde Bildliste.
  const kapitel = bfSectionBilderSetzen(
    ohneKetteWeg(
      einmal([...(deal.WISSEN?.kapitel ?? []), ...(original.WISSEN?.kapitel ?? [])], (k) => k.titel),
      weg.wissen,
      'titel',
    ),
    basis,
  );
  const stimmen = {
    ...original.STIMMEN_GOOGLE,
    instagram: BF_IG_UEBERSCHRIFT,
    stimmen: einmal(
      [...(deal.STIMMEN_GOOGLE?.stimmen ?? []), ...(original.STIMMEN_GOOGLE?.stimmen ?? [])],
      (s) => s.text,
    ),
  };
  const faq = {
    ...deal.FAQ,
    fragen: ohneKetteWeg(
      einmal([...(deal.FAQ?.fragen ?? []), ...ohnePreisFragen(original.FAQ?.fragen)], frageSchluessel),
      weg.faq,
      'f',
    ),
  };
  return (
    <>
      <DealStile qione />
      <AlphaVorlage
        product={product}
        daten={deal}
        ketten={ketten}
        vertrauen={<EuGewaehrleistungsHinweis />}
        slots={{
          // Nutzen als eigener Abschnitt direkt vor dem Wissen (Muster Z20 der Vorlage): mit den festen
          // Section-Bildern (EL-20261128-e9f6b23e) wurde konfig-wissen sonst ein Block über dem
          // Fünffachen des Medians (Design-Rubrik: Sektions-Ausreißer). Reihenfolge und Inhalt bleiben gleich.
          tragen: <QiOneNutzen daten={original.NUTZEN} />,
          wissen: (
            <>
              <AlphaWissen
                kapitel={kapitel}
                studien={deal.WISSEN?.studien ?? original.WISSEN?.studien}
                bilder={product?.images?.nodes ?? []}
              />
            </>
          ),
          stimmen: (
            <>
              <QiOneWeltrekord daten={original.WELTREKORD} />
              <AlphaStimmen daten={stimmen} igProdukt="QiOne 2 Pro" />
            </>
          ),
          faq: (
            <>
              <BfSchlussBanner ohneKette={nurBand ? ohneKette : null} />
              <AlphaFaqMitRate daten={mitPreis(faq, preisText)} product={product} />
            </>
          ),
        }}
      />
    </>
  );
}

/** QiBracelet® / QiHome® Air wie ihre Kaufseite, ohne Gerätevergleich (normale Preise). */
function BfDealProdukt({product, ketten, basis, daten: roh}) {
  const daten = useMemo(() => (roh ? mitBoxBild(ohneDartsch(roh), basis) : null), [roh, basis]);
  if (!daten) return null;
  return (
    <>
      <DealStile />
      <AlphaVorlage
        product={product}
        daten={daten}
        ketten={ketten}
        vertrauen={<EuGewaehrleistungsHinweis />}
        slots={{
          // QiHome Air: die Einsatz-Kacheln („Wohnung. Haus. Praxis.“) stehen im
          // Original im Vergleichs-Slot vor dem Gerätevergleich; nur sie kommen mit.
          vergleich: daten.EINSATZ ? <Einsatz daten={daten.EINSATZ} /> : null,
          wissen: (
            <AlphaWissen
              kapitel={bfSectionBilderSetzen(daten.WISSEN.kapitel, basis)}
              studien={daten.WISSEN.studien}
              bilder={product?.images?.nodes ?? []}
            />
          ),
          stimmen: (
            <AlphaStimmen
              daten={{...daten.STIMMEN_GOOGLE, instagram: BF_IG_UEBERSCHRIFT}}
              igProdukt={IG_PRODUKT[basis] ?? null}
            />
          ),
          faq: (
            <>
              <BfSchlussBanner />
              <AlphaFaqMitRate daten={daten.FAQ} product={product} />
            </>
          ),
        }}
      />
    </>
  );
}
