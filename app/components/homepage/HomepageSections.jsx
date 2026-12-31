import {HerobannerFeatured} from '~/components/index-components/HerobannerFeatured';
import {ZellDiagramme} from '~/components/index-components/ZellDiagramme';
import {Bewertungsblock} from '~/components/reusables/Bewertungsblock';
import {YoutubeTimestamp} from '~/components/reusables/YoutubeTimestamp';
import {LogoBar} from '~/components/reusables/LogoBar';
import {Richtext} from '~/components/reusables/Richtext';
import {InfoSlider} from '~/components/index-components/InfoSlider';
import {ScrollMikroskopVideo} from '~/components/index-components/ScrollMikroskopVideo';
import {Studien} from '~/components/reusables/Studien';
import {PeerReviewStudies} from '~/components/reusables/PeerReviewStudies';
import {FeaturedProduct} from '~/components/index-components/FeaturedProduct';
import {UpsellLineUp} from '~/components/UpsellLineUp';
import {ExterneStimmen} from '~/components/reusables/ExterneStimmen';
import {Finanzierungsbanner} from '~/components/index-components/Finanzierungsbanner';
import {SingleImage} from '~/components/reusables/SingleImage';
import {CallToAction} from '~/components/index-components/CallToAction';
import {HeroBanner} from '~/components/reusables/HeroBannerParallax';
import {GitterchipMoleculesScrub} from '~/components/reusables/GitterchipMoleculesScrub';

/**
 * Reine Praesentationskomponente: exakt das Sektions-JSX der Startseite.
 * Kein useLoaderData — der gerenderte DOM ist byte-identisch zur Startseite.
 *
 * @param {{overrides?: object}} props
 *   `overrides` ist ein Stufe-2-Hook (LP-spezifische Anpassung von Sektionen)
 *   und wird JETZT bewusst NICHT ausgewertet. Vorhanden, damit eine neue LP
 *   spaeter nur einen Registry-Eintrag + eine Duennroute braucht.
 */
export function HomepageSections({overrides = {}}) {
  return (
    <div className="home">
      <HerobannerFeatured dataSection="hero" />
      <ZellDiagramme dataSection="zell-diagramme"/>

      <LogoBar dataSection="logo-bar"/>

      <Richtext
        dataSection="nutzer-statistik"
        alignment="center"
        text={<h2>"87 % der Nutzer berichten von positiven <br /> Veränderungen in ihrem Wohlbefinden nach der <br /> Anwendung der Qi Blanco® Produkte."</h2>} />
      <InfoSlider dataSection="info-slider" />
      {/* BEWERTUNGSBLOCK — hier stand das Original, von dem alle anderen Seiten
          abgeschrieben haben: die zwei Hälften als Geschwister ohne gemeinsamen
          Eltern, samt von Hand getipptem <h2>. Genau diese Bauform ist auf vier
          Landingpages kopiert worden, und auf zweien davon liefen die Hälften
          danach in zwei Breitensystemen (gemessen 2026-09-21: 100 px Überhang je
          Seite). Die Referenz benutzt jetzt selbst den Baustein, den sie
          hervorgebracht hat — sonst bleibt die Vorlage die letzte Abschrift.

          Der gerenderte DOM bleibt bis auf den umschließenden Wrapper gleich:
          dieselben zwei Hälften, dieselbe Überschrift, dieselben
          data-section-Anker "google-reviews" und "reputon-reviews" (Schlüssel in
          verhalten.db, deshalb unverändert). `.home` ist normaler Blockfluss ohne
          flex/grid, der Wrapper ist damit layoutneutral.

          KEIN WEGLINK UNTER DEM BLOCK (CHRISTIAN 2026-09-28 KEIN WEGLINK):
          der Link auf /pages/bewertungen stand hier seit dem 2026-09-25 und
          ist ersatzlos entfernt. Christian: „wenn man oben auf die Sterne
          klickt, kommt man ja direkt auf Google, was sehr viel Authentizität
          schafft. Dass da noch ein Link ist, der weg von der verkaufsstarken
          LP oder Shopseite führt, ist verkaufspsychologisch nicht gut." Die
          Sperre dagegen: homepage-bauer/bin/weglink-sperre (Tor in hb-deploy). */}
      <Bewertungsblock />
      {/* VORAUSSCHAUENDES LADEN (Job 20260903-BAU-vorausschauendes-laden-...,
          Christian 2026-09-03). Diese drei Testimonials luden bis heute je
          einen ECHTEN YouTube-Player beim Seitenaufbau — gemessen 3 Player und
          1,18 MB Video-Infrastruktur, BEVOR irgendjemand geklickt hat, auf
          jedem Seitenaufruf und für die große Mehrheit vergeblich.

          Jetzt: Facade-Muster über den BESTANDS-Baustein YoutubeTimestamp
          (seit Juli auf acht Seiten live, P10 — nichts Neues erfunden).
          SSR rendert nur das Vorschaubild; der Player kommt beim Klick.
          `vorwaermen` steht seit dem 2026-09-03 auf false: gemessen bringt
          es dem kreuz-seitigen iframe nichts (Job 20260905-MESSEN-wirkt-
          preconnect-wirklich-...; Chrome trennt die Verbindungen nach
          NetworkAnonymizationKey, der vorgewärmte Socket liegt in einer
          anderen Partition als die iframe-Navigation). Der Kostenteil der
          Umstellung — kein Player vor dem Klick — ist davon unberührt.
          `noscriptFallback` hält den Klickweg ohne JavaScript offen — das
          abgeloeste <iframe> konnte das, ein <button> kann es sonst nicht.

          Poster je Video vorab gemessen: alle drei tragen ein echtes
          maxresdefault 1280x720 (kein Hochskalieren, keine Verschlechterung).
          Klasse .YoutubeIframe bleibt bewusst als Kleid stehen: identische
          Geometrie (max-width 800, 16:9, margin 50px auto) wie vorher. */}
      <YoutubeTimestamp
        dataSection="youtube-testimonial-preis"
        videoId="jyLyXZqHxaw"
        titel="Erfahrungsbericht von Constantin Preis"
        className="YoutubeIframe YoutubeIframe--facade"
        playClassName="YoutubeIframe--facade__play"
        sizes="(max-width: 840px) 100vw, 800px"
        noscriptFallback />
      <YoutubeTimestamp
        dataSection="youtube-testimonial-tepperwein"
        videoId="aG36zJKxDzg"
        titel="Erfahrungsbericht von Nada und Kurt Tepperwein"
        className="YoutubeIframe YoutubeIframe--facade"
        playClassName="YoutubeIframe--facade__play"
        sizes="(max-width: 840px) 100vw, 800px"
        noscriptFallback />
      <YoutubeTimestamp
        dataSection="youtube-testimonial-guse"
        videoId="zIfDQ1N60fI"
        titel="Erfahrungsbericht von Michelle Christin Guse"
        className="YoutubeIframe YoutubeIframe--facade"
        playClassName="YoutubeIframe--facade__play"
        sizes="(max-width: 840px) 100vw, 800px"
        noscriptFallback />

      {/* Externe Stimmen (Job 20260903-BAU-externe-stimmen-startseite-...):
          Fremdbelege als EINE Reihe, direkt unter den drei Testimonial-Videos
          und VOR den eigenen Studien - Fremdbeleg wirkt vor Eigenbeleg.
          Maxim ist hierher UMGEZOGEN (vorher unterhalb des Mikroskop-Videos);
          die Komponente selbst ist unveraendert. */}
      <ExterneStimmen dataSection="externe-stimmen" />

      <PeerReviewStudies />

      <Studien dataSection="studien" headline="Wirkung an menschlichen Zellen bestätigt!" />

      {/* Nähe-Laden seit 22.10.2026 (Christian Z6/Z12 vom 14.10.: „Slow
          Motion Laden überall", Vorschaubild statt dunklem Kasten). Zweiter
          Schritt nach den Kanarien-Seiten (seit 14.10. im Wächter lazy ok mit
          Vorschaubild). Die Startseite ist Arm A von start-e1-gs081: der
          Wechsel steht dort als Störgröße mit Merge-Zeit (heatmap-manager
          experimente.yaml). Rückweg je Block: laden="bisher". */}
      <ScrollMikroskopVideo dataSection="mikroskop-video" laden="naehe" />

      <Finanzierungsbanner dataSection="finanzierung" />

      <div className='NormalSectionSize text-center' data-section="chip-design">
      <h2>
        Dank innovativem Chip-Design: <br />
        QiOne® 2 Pro und QiBracelet® - Jetzt 8x stärker!
      </h2>
      <p style={{marginBottom: "50px"}}><b>Persönliches Wachstum, Schutz vor 5G & E-Smog,
        Gesteigerte Anbindung zum Quantenfeld</b></p>
      </div>
      {/* Produkt-Demo direkt nach dem Chip-Design-Erklaerblock (erklaeren ->
          zeigen, GL-DES-0009 SHOW IT): GitterChip-Molecules-Scrub, Quellen/
          Overlays zentral im Wrapper. Die Startseite ist voll anker-
          instrumentiert -> dataSection hier korrekt (kein Collector-Kapern). */}
      <GitterchipMoleculesScrub dataSection="gitterchip-video" laden="naehe" />
      <SingleImage dataSection="chip-vergleich" link={"https://cdn.shopify.com/s/files/1/0279/3095/1750/files/GitterChips_Vergleich-min.webp?v=1699381065"} size={"normal"} alt="Gitterchip® im Vergleich: QiOne® 1, QiOne® 2 Pro und QiBracelet®, jeweils von der Seite, schräg und von vorn"/>
      <div className="text-center mt-2" data-section="chip-cta">
        <a className="btn--primary m-center" href="/products/qione-2-pro">Hole dir jetzt deinen QiOne® 2 Pro</a>
      </div>
      <FeaturedProduct
        dataSection="featured-qione-2-pro"
        linkKaufseite="/products/qione-2-pro"
        linkDetailseite="/pages/qione-2-pro-details"
        title="QiOne® 2 Pro"
        label="Kompakt. Innovativ. Stark."
        bildRechts="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-qione-2-pro-frei-vorn-v1-1024x1024.webp?v=1798699493"
        bildLinks="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-qione-2-pro-frei-seite-v1-1024x1024.webp?v=1798699505" />
      <FeaturedProduct
        dataSection="featured-qibracelet"
        linkKaufseite="/products/qibracelet"
        linkDetailseite="/pages/qibracelet-details"
        title="Das QiBracelet®"
        label="Eleganz und Schutz - dein Support."
        bildRechts="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/01_2048px-Alpha_1.webp?v=1667284638"
        bildLinks="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/02_2048px-Alpha_1.webp?v=1667284591" />
      <FeaturedProduct
        dataSection="featured-qihome-air"
        linkKaufseite="/products/qihome-air"
        linkDetailseite="/pages/qihome-details"
        title="Das QiHome® Air"
        label="Gesundes Zuhause, produktives Umfeld."
        bildRechts="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/QiHomeAir-Front-Alpha-Web2_1024x1024_741c3ad5-b5f7-49bf-89d4-c9b4a961545b.webp?v=1669000329"
        bildLinks="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/QiHome_side_alpha2-800x868-1_1.png?v=1667284770" />

      <CallToAction dataSection="cta-kohaerentes-wasser" text={
        <>
        <h2>Lass deinen QiOne® 2 Pro kohärentes Wasser für dich produzieren</h2>
        <p className="CallToActionBenefits">
          <strong>✅ 100% deutsche Produktion</strong>
        </p>
        <p className="CallToActionBenefits">
          <strong>✅ Hochwertigste Materialien</strong>
        </p>
        <p className="CallToActionBenefits">
          <strong>✅ Weltweiter Versand</strong>
        </p>
      </>
      }
      link={"/products/qione-2-pro"}
      linkStyle={"primary"}
      linkText={"Erlebe jetzt den Unterschied"}
      img={"https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-qione-2-pro-frei-vorn-v1-1024x1024.webp?v=1798699493"}
      imgBreite={1024}
      imgHoehe={1024}
      imgAlt="QiOne® 2 Pro mit goldfarbenem Gitterchip® und eingeprägtem Qi-Blanco-Zeichen" />
      <div className="Stretched mt-[100px]!" data-section="superhuman-banner">
      <HeroBanner
        backgroundImage={"qiblanco-com-in-5-stufen-zum-superhuman-hintergrund.png?v=1645178965"}
        headline="Der Qi Blanco® Video-Kurs:"
        subheadline="In 5 Stufen zum Superhuman"
        height={300}
        parallax={true}/>
      </div>
        <CallToAction
          dataSection="cta-videokurs"
          img={"https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qiblanco-com-in-5-stufen-zum-superhuman-masterclass-showcase-app-526x296.png?v=1645756351"}
          imgBreite={526}
          imgHoehe={296}
          imgAlt="Der Videokurs „In 5 Stufen zum Superhuman“ auf Laptop und Smartphone"
          text={
          <>
            <h2>DER KOSTENLOSE VIDEO-KURS</h2>
            <p><strong>Erfahre, wie du in 5 einfachen Schritten:</strong></p>
            <p className='mt-2'><strong>✅ Deinen Körper von Umweltgiften befreist</strong></p>
            <p><strong>✅ Deine mentale Stärke aufbaust</strong></p>
            <p><strong>✅ Dich effektiv gegen E-Smog und 5G schützt</strong></p>
          </>
          }
          link={"/pages/superhuman"}
          linkStyle={"secondary"}
          linkText={"Jetzt kostenlos starten"}
        />
      <UpsellLineUp dataSection="upsell-lineup" />
    </div>
  );
}
