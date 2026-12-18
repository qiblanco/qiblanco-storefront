/**
 * Hat das Video überhaupt eine abspielbare Quelle? (Qi Alpha A, TapFilm)
 *
 * Safari/WebKit: ruft die Seite play() auf ein Video, für das der Browser
 * keine Quelle gefunden hat (networkState NETWORK_NO_SOURCE, keine
 * currentSrc), wechselt WebKit vom Poster auf das leere Videobild: das Feld
 * wird schwarz, obwohl das Poster gesetzt ist, und pause() holt es nicht
 * zurück. Gemessen 18.12.2026 (Job 20261218-folge-the-alpha-safari-video-
 * schwarz, Playwright-WebKit Desktop Safari): Poster + load() ohne play()
 * zeigt das Poster (78 % helle Pixel), dasselbe mit play() danach 0 %.
 * Ein Aufruf mitten in der Quellenwahl (direkt nach load()) schadet nicht.
 *
 * Darum spielt TapFilm nur, wenn eine Quelle da ist oder die Wahl noch
 * läuft; fehlt sie, bleibt das Poster stehen, und `loadstart` (eine Quelle
 * wurde doch gewählt) holt das Abspielen nach.
 */
export const KEINE_QUELLE = 3; // HTMLMediaElement.NETWORK_NO_SOURCE

export function ohneQuelle(v) {
  return Boolean(v) && v.networkState === KEINE_QUELLE && !v.currentSrc;
}
