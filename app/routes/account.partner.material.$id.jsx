import {materialAntwort} from '~/lib/partner-mediathek';

/**
 * GET /account/partner/material/<id>: ein PDF der Mediathek (Ressourcenroute, kein Markup).
 * Job 20261226-partnerbereich-mediathek-abschnitt-auf-qiblanco-com.
 * Zugang, Fehlerfälle und Rückweg stehen in app/lib/partner-mediathek.js.
 *
 * @param {import('react-router').LoaderFunctionArgs}
 */
export function loader({context, params}) {
  return materialAntwort({id: params.id, customerAccount: context.customerAccount});
}
