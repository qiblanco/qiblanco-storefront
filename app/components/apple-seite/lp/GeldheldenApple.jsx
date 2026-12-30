import {useRef, useState} from 'react';
import {CartForm} from '@shopify/hydrogen';
import {useAside} from '~/components/Aside';
import {LoopFilm} from '~/components/apple-seite/produkt-details/TechnikKette';
import {mitMarkeR} from '~/components/reusables/MarkeR';
import {YoutubeTimestamp} from '~/components/reusables/YoutubeTimestamp';
import {GELDHELDEN_CODE, mitGeldheldenRabatt} from '~/lib/geldhelden';
import {useGoogleRating} from '~/lib/googleRating';
import {useKaufleisteSicht} from '~/lib/kaufleiste-sicht';
import {useMarktLand} from '~/lib/markt-land';
import {bruttoAnzeige, formatPreis} from '~/lib/markt-pricing';
import lpAppleStyles from '~/styles/lp-apple.css?url';
import kaufleisteStyles from '~/styles/produkt-details-apple.css?url';
import geldheldenStyles from '~/styles/geldhelden.css?url';
import {AppleSeite} from '../AppleSeite';
import {AppleAnna, AppleFaq, AppleStimmen, AsBild} from '../AppleSektionen';
import {
  ANGEBOT,
  FRAGEN,
  GESCHICHTE,
  KNOPF,
  KOPF,
  PODCAST,
  STIMME,
  STUDIEN,
  VORTEILE,
  WIRKUNG,
} from './geldhelden-daten.js';

/*
 * /pages/geldhelden (Christian 29.12.2026): „eine klassische Landingpage
 * bezogen auf Geldhelden … im Apple-Stil … wo dann einfach der Rabattcode
 * schon eingebaut ist“. Ein Produkt, ein Ziel, ein Gedanke je Abschnitt.
 *
 * Jeder Kaufknopf legt den QiOne® 2 Pro in den Warenkorb und schickt den Code
 * mit (routes/cart.jsx, LinesAdd + discountCode). Preis, Abzug und Endpreis
 * stehen vorher auf der Seite, gerechnet aus dem Shopify-Preis des Markts.
 * Texte und Bilder: geldhelden-daten.js.
 */
function rechnung(product, land) {
  const variante =
    product?.variants?.nodes?.find((v) => v.availableForSale) ??
    product?.variants?.nodes?.[0];
  const {amount, currencyCode = 'EUR'} = variante?.price ?? {};
  const nach = mitGeldheldenRabatt(amount);
  if (!variante || nach == null) return {variante: null};
  const brutto = (n) => bruttoAnzeige(n, product.handle, currencyCode, land);
  const liste = brutto(amount);
  const preis = brutto(nach);
  const text = (n) => formatPreis(n, currencyCode);
  return {
    variante,
    liste: text(liste),
    abzug: text(Math.round((liste - preis) * 100) / 100),
    preis: text(preis),
  };
}

/** Derselbe Weg wie AddToCartButton (LinesAdd), dazu der Code und die eigene Marke. */
function Kaufknopf({variante}) {
  const {open} = useAside();
  const kaufbar = Boolean(variante?.availableForSale);
  const lines = kaufbar
    ? [{merchandiseId: variante.id, quantity: 1, selectedVariant: variante}]
    : [];
  return (
    <div className="gh-kauf">
      <CartForm
        route="/cart"
        inputs={{lines, discountCode: GELDHELDEN_CODE}}
        action={CartForm.ACTIONS.LinesAdd}
      >
        {(fetcher) => (
          <button
            type="submit"
            className="btn--primary"
            data-gh-kauf=""
            data-qb-kaufknopf=""
            disabled={!kaufbar || fetcher.state !== 'idle'}
            onClick={() => open('cart')}
          >
            {kaufbar ? KNOPF : 'Ausverkauft'}
          </button>
        )}
      </CartForm>
    </div>
  );
}

function Kopf({r}) {
  return (
    <section className="gh-kopf" data-section="as-hero">
      <p className="as-overline">{mitMarkeR(KOPF.overline)}</p>
      <h1 className="as-h1">{mitMarkeR(KOPF.titel)}</h1>
      <figure className="gh-kopf-bild">
        <AsBild
          bild={KOPF.bild}
          sofort
          sizes360="(min-width: 750px) 440px, 272px"
        />
      </figure>
      <p className="as-unter">{mitMarkeR(KOPF.unter)}</p>
      <Kaufknopf variante={r.variante} />
      {r.preis ? (
        <p className="gh-kopf-preis">
          <strong>{r.preis}</strong>
          <span>{KOPF.preiszeile}</span>
        </p>
      ) : null}
    </section>
  );
}

function Geschichte() {
  return (
    <section
      className="as-sektion as-band"
      data-band-seite="rechts"
      data-section="as-band"
    >
      <figure className="as-band-bild">
        <AsBild
          bild={GESCHICHTE.bild}
          sizes="(min-width: 750px) 540px, 100vw"
        />
      </figure>
      <div className="as-band-text">
        <p className="as-etikett">{GESCHICHTE.etikett}</p>
        <h2 className="as-h2">{mitMarkeR(GESCHICHTE.titel)}</h2>
        {GESCHICHTE.absaetze.map((p) => (
          <p key={p} className="as-absatz">
            {mitMarkeR(p)}
          </p>
        ))}
      </div>
    </section>
  );
}

/** Ausschnitt mit Ton: startet erst auf Tipp, bis dahin steht das Bild. */
function Ausschnitt() {
  const ref = useRef(null);
  const [spielt, setSpielt] = useState(false);
  // Vor dem Tipp stumm (ohne Bedienleiste verlangt das iPhone das), der Tipp schaltet den Ton ein.
  const starte = () => {
    const video = ref.current;
    if (!video) return;
    video.muted = false;
    video.play()?.catch(() => setSpielt(true));
  };
  return (
    <div className="gh-clip" data-gh-clip="">
      {/* Der gesprochene Text steht im Bild (Untertitel eingebrannt). */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={ref}
        src={PODCAST.clip.mp4}
        poster={PODCAST.clip.poster}
        width={1280}
        height={720}
        preload="none"
        playsInline
        controls={spielt}
        muted={!spielt}
        data-video-familie="shopify-cdn"
        aria-label={PODCAST.clip.titel}
        onPlay={() => setSpielt(true)}
      />
      {spielt ? null : (
        <button
          type="button"
          className="gh-clip-start"
          aria-label={`${PODCAST.clip.titel} abspielen`}
          onClick={starte}
        >
          <span aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function Podcast() {
  return (
    <section className="gh-podcast as-dunkel" data-section="gh-podcast">
      <div className="gh-podcast-innen">
        <p className="as-etikett">{PODCAST.etikett}</p>
        <h2 className="as-h2">{mitMarkeR(PODCAST.titel)}</h2>
        <Ausschnitt />
        <p className="gh-clip-zeile">{PODCAST.clip.zeile}</p>
        <div className="gh-folge" data-gh-folge={PODCAST.folge.id}>
          <YoutubeTimestamp
            videoId={PODCAST.folge.id}
            titel={PODCAST.folge.titel}
            thumbnail={PODCAST.folge.poster}
            sizes="(min-width: 750px) 480px, 100vw"
          />
          <div>
            <h3 className="gh-h3">{PODCAST.folge.titel}</h3>
            <p className="as-absatz">{mitMarkeR(PODCAST.folge.text)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Wirkung() {
  return (
    <section className="as-sektion gh-wirkung" data-section="gh-wirkung">
      <p className="as-etikett">{WIRKUNG.etikett}</p>
      <h2 className="as-h2">{mitMarkeR(WIRKUNG.titel)}</h2>
      <div className="gh-film">
        <LoopFilm medium={WIRKUNG.film} />
      </div>
      <ol className="gh-schritte">
        {WIRKUNG.schritte.map((s) => (
          <li key={s.titel}>
            <h3 className="gh-h3">{mitMarkeR(s.titel)}</h3>
            <p className="as-absatz">{mitMarkeR(s.text)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Ein Balken, 0 bis 100 %. Der Strich steht beim Wert der Zellen ohne Strahlung. */
function Balken({name, wert, kontrolle, mit = false}) {
  return (
    <div className={`gh-balken${mit ? ' gh-balken--mit' : ''}`}>
      <span className="gh-balken-name">{mitMarkeR(name)}</span>
      <span className="gh-balken-bahn" aria-hidden="true">
        <span style={{width: `${wert}%`}} />
        <i style={{left: `${kontrolle}%`}} />
      </span>
      <span className="gh-balken-wert">
        {wert.toLocaleString('de-DE', {minimumFractionDigits: 1})} %
      </span>
    </div>
  );
}

function Studien() {
  return (
    <section className="as-sektion gh-studien" data-section="gh-studien">
      <p className="as-etikett">{STUDIEN.etikett}</p>
      <h2 className="as-h2">{mitMarkeR(STUDIEN.titel)}</h2>
      <p className="as-absatz">{mitMarkeR(STUDIEN.text)}</p>
      <ul className="gh-werte">
        {STUDIEN.werte.map((w) => (
          <li key={w.titel}>
            <h3 className="gh-h3">{w.titel}</h3>
            <Balken name={STUDIEN.ohne} wert={w.ohne} kontrolle={w.kontrolle} />
            <Balken
              name={STUDIEN.mit}
              wert={w.mit}
              kontrolle={w.kontrolle}
              mit
            />
          </li>
        ))}
      </ul>
      <p className="gh-klein">{mitMarkeR(STUDIEN.hinweis)}</p>
      <a className="as-link" href={STUDIEN.link.href}>
        {STUDIEN.link.text}
      </a>
    </section>
  );
}

/** Eine Kundenstimme im Wortlaut; die übrigen stehen in der Google-Leiste darunter. */
function Stimme() {
  return (
    <section className="as-sektion gh-stimme" data-section="gh-stimme">
      <blockquote data-gh-zitat="">
        <p>„{STIMME.text}“</p>
        <cite>{STIMME.quelle}</cite>
      </blockquote>
    </section>
  );
}

function Vorteile() {
  return (
    <section className="as-sektion" data-section="gh-vorteile">
      <h2 className="as-h2">{mitMarkeR(VORTEILE.titel)}</h2>
      <div className="gh-vorteile">
        <figure>
          <AsBild
            bild={VORTEILE.bild}
            sizes="(min-width: 750px) 460px, 100vw"
          />
          <figcaption className="gh-klein">{VORTEILE.bild.zeile}</figcaption>
        </figure>
        <ul className="as-kacheln">
          {VORTEILE.kacheln.map((k) => (
            <li key={k.titel} className="as-kachel">
              <h3 className="as-kachel-titel">{mitMarkeR(k.titel)}</h3>
              <p className="as-kachel-satz">{mitMarkeR(k.satz)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Angebot({r}) {
  return (
    <section className="gh-angebot" id="angebot" data-section="gh-angebot">
      <div className="gh-angebot-innen">
        <figure className="gh-angebot-bild">
          <AsBild bild={ANGEBOT.bild} sizes="(min-width: 750px) 480px, 100vw" />
        </figure>
        <div>
          <h2 className="as-h2">{mitMarkeR(ANGEBOT.titel)}</h2>
          <p className="as-absatz">{mitMarkeR(ANGEBOT.text)}</p>
          {r.preis ? (
            <dl className="gh-rechnung" data-gh-preisblock="">
              <div>
                <dt>{mitMarkeR('QiOne® 2 Pro')}</dt>
                <dd data-gh-listenpreis="">{r.liste}</dd>
              </div>
              <div>
                <dt>
                  Dein Code <b>{GELDHELDEN_CODE}</b>
                </dt>
                <dd>
                  −<span data-gh-abzug="">{r.abzug}</span>
                </dd>
              </div>
              <div className="gh-rechnung-summe">
                <dt>Dein Preis</dt>
                <dd data-gh-preis="" data-qb-preis="">
                  {r.preis}
                </dd>
              </div>
            </dl>
          ) : null}
          <Kaufknopf variante={r.variante} />
          <ul className="gh-zusagen">
            {ANGEBOT.zusagen.map((z) => (
              <li key={z}>{mitMarkeR(z)}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Kaufleiste am Handy: steht, sobald kein Kaufknopf der Seite im Bild ist. */
function Leiste({seite, r}) {
  const sichtbar = useKaufleisteSicht(
    () => {
      const wurzel = document.querySelector(`[data-apple-seite='${seite}']`);
      const kopf = wurzel?.querySelector('.gh-kopf .gh-kauf');
      return kopf
        ? {kopf, knoepfe: [...wurzel.querySelectorAll('section .gh-kauf')]}
        : null;
    },
    (lage) =>
      window.matchMedia('(max-width: 749px)').matches &&
      lage.kopf.darueber &&
      !lage.knoepfe.imBild,
    [seite],
  );
  return (
    <div
      className={`pd-kaufleiste${sichtbar ? ' pd-kaufleiste--sichtbar' : ''}`}
      data-section="gh-kaufleiste"
      data-kaufleiste-mobil="an"
      data-qb-chat-weicht={sichtbar ? '' : undefined}
      aria-hidden={sichtbar ? undefined : 'true'}
    >
      {sichtbar ? (
        <>
          <p className="pd-kaufleiste-auswahl">
            <span className="pd-kaufleiste-name">{r.preis}</span>
            <span className="pd-kaufleiste-preis">Rabatt schon drin</span>
          </p>
          <Kaufknopf variante={r.variante} />
        </>
      ) : null}
    </div>
  );
}

export function GeldheldenApple({seite, product}) {
  const r = rechnung(product, useMarktLand());
  const note = useGoogleRating().value;
  return (
    <>
      <link rel="stylesheet" href={lpAppleStyles} />
      <link rel="stylesheet" href={kaufleisteStyles} />
      <link rel="stylesheet" href={geldheldenStyles} />
      {/* Sterne in Leiste und Kopfband so weit gefüllt wie die Note (geldhelden.css). */}
      <style>{`body{--gh-sterne-voll:${note * 20}%}`}</style>
      <AppleSeite seite={seite}>
        <Kopf r={r} />
        <Geschichte />
        <Podcast />
        <Wirkung />
        <Studien />
        <Vorteile />
        <Stimme />
        <AppleStimmen />
        <Angebot r={r} />
        <AppleFaq titel="Deine Fragen" fragen={FRAGEN} />
        <AppleAnna />
        <Leiste seite={seite} r={r} />
      </AppleSeite>
    </>
  );
}

export default GeldheldenApple;
