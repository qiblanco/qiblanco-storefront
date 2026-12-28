import {useEffect, useRef, useState} from 'react';
import dropStyles from '~/styles/drop-into-yourself.css?url';

/*
 * /pages/drop-into-yourself: ENTWURF (Elina, EL-20261228-bacd699d).
 * NICHT MERGEN und nicht live ohne Elinas ausdrückliches GO.
 *
 * Ein Vollbild-Abschnitt: Hintergrundvideo, H1, ein Knopf für den Ton.
 * DUNKEL wie /pages/video-galerie-vorschau: nirgends verlinkt, nicht im Menü,
 * nicht in der Sitemap. noindex, nofollow als Doppelgate (Meta-robots +
 * X-Robots-Tag), kein canonical, kein Open Graph.
 *
 * Rückbau: diese Datei und app/styles/drop-into-yourself.css löschen.
 */
const DATEIEN =
  'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-drop-into-yourself';

// Dieselben zwei Abfragen steuern Bild, Video und Anordnung (CSS).
const HANDY = '(max-aspect-ratio: 4/5)';
const RUHIG = '(prefers-reduced-motion: reduce)';

export function links() {
  return [{rel: 'stylesheet', href: dropStyles}];
}

/** @type {MetaFunction} */
export const meta = () => [
  {title: 'Drop into yourself | Qi Blanco'},
  {name: 'robots', content: 'noindex,nofollow'},
];

/** @type {HeadersFunction} */
export const headers = () => ({'X-Robots-Tag': 'noindex, nofollow'});

export default function DropIntoYourself() {
  const videoRef = useRef(null);
  const [sichtbar, setSichtbar] = useState(false);
  const [tonAn, setTonAn] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const handy = window.matchMedia(HANDY);
    const ruhig = window.matchMedia(RUHIG);

    // Die Beschriftung folgt dem Video selbst, nicht dem letzten Druck: hält
    // iOS das Video an (Anruf, Sperrbildschirm), steht wieder „Mit Ton erleben“.
    const abgleichen = () => setTonAn(!video.muted && !video.paused);
    const einblenden = () => setSichtbar(true);
    const quelle = () =>
      `${DATEIEN}-${handy.matches ? 'handy' : 'desktop'}.mp4`;

    // Gerät gedreht: andere Datei, gleiche Stelle, gleicher Ton-Zustand.
    const formatWechsel = () => {
      const stelle = video.currentTime;
      const lief = !video.paused;
      setSichtbar(false);
      video.src = quelle();
      video.currentTime = stelle;
      if (lief) abspielen(video);
    };
    const bewegungWechsel = () => {
      if (ruhig.matches) {
        video.pause();
        setSichtbar(false);
      } else {
        stummStarten(video);
      }
    };
    const zurueckImBild = () => {
      if (!document.hidden && !ruhig.matches && video.paused) {
        stummStarten(video);
      }
    };

    video.addEventListener('playing', einblenden);
    for (const e of ['play', 'pause', 'volumechange']) {
      video.addEventListener(e, abgleichen);
    }
    handy.addEventListener('change', formatWechsel);
    ruhig.addEventListener('change', bewegungWechsel);
    document.addEventListener('visibilitychange', zurueckImBild);

    // Bei „Bewegung reduzieren“ lädt das Video erst auf Knopfdruck.
    video.preload = ruhig.matches ? 'none' : 'auto';
    video.src = quelle();
    if (!ruhig.matches) stummStarten(video);

    return () => {
      video.removeEventListener('playing', einblenden);
      for (const e of ['play', 'pause', 'volumechange']) {
        video.removeEventListener(e, abgleichen);
      }
      handy.removeEventListener('change', formatWechsel);
      ruhig.removeEventListener('change', bewegungWechsel);
      document.removeEventListener('visibilitychange', zurueckImBild);
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, []);

  const umschalten = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.muted && !video.paused) {
      if (window.matchMedia(RUHIG).matches) video.pause();
      else video.muted = true;
      return;
    }
    video.muted = false;
    video.currentTime = 0;
    abspielen(video);
  };

  return (
    <section className="diy">
      <picture>
        <source
          media={`${RUHIG} and ${HANDY}`}
          srcSet={`${DATEIEN}-still-handy.jpg`}
        />
        <source media={RUHIG} srcSet={`${DATEIEN}-still-desktop.jpg`} />
        <source media={HANDY} srcSet={`${DATEIEN}-start-handy.jpg`} />
        <img
          className="diy__bild"
          src={`${DATEIEN}-start-desktop.jpg`}
          alt=""
          fetchPriority="high"
        />
      </picture>
      <video
        ref={videoRef}
        className={sichtbar ? 'diy__video diy__video--da' : 'diy__video'}
        muted
        playsInline
        loop
        preload="none"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
      />
      <h1 className="diy__titel" lang="en">
        Drop into yourself
      </h1>
      <button type="button" className="diy__knopf" onClick={umschalten}>
        {tonAn ? 'Ton aus' : 'Mit Ton erleben'}
      </button>
    </section>
  );
}

function stummStarten(video) {
  video.muted = true;
  // Abgelehnt (z. B. Stromsparmodus am iPhone): das Startbild bleibt stehen,
  // der Knopf spielt trotzdem ab.
  video.play().catch(() => {});
}

function abspielen(video) {
  video.play().catch((fehler) => {
    // AbortError = ein neuer Ladevorgang hat diesen abgelöst, kein Verbot.
    if (fehler?.name === 'NotAllowedError') stummStarten(video);
  });
}

/** @typedef {import('react-router').MetaFunction} MetaFunction */
/** @typedef {import('react-router').HeadersFunction} HeadersFunction */
