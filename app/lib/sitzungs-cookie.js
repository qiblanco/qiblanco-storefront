/*
 * Sitzungs-Cookie der Länder-Weiche: hält eine Sitzung im deutschen Shop. Eigene
 * Datei, damit eine Kaufseite ihn setzen kann, ohne die Umschalter-Tabelle
 * (shop-switch.js) mitzuladen.
 */
export const SITZUNGS_COOKIE = 'qb_markt';
export const SITZUNGS_COOKIE_ZEILE = `${SITZUNGS_COOKIE}=DE; Path=/; Secure; SameSite=Lax`;
