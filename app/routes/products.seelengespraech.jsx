import {redirect} from 'react-router';

/*
 * /products/seelengespraech -> /pages/seelengespraech. Das Ticket hat keine eigene Produktseite; der Name im Warenkorb
 * verlinkt aber auf /products/<handle>. Query bleibt. Gehört zu pages.seelengespraech.jsx.
 */

/** @param {import('react-router').LoaderFunctionArgs} args */
export async function loader({request}) {
  const url = new URL(request.url);
  throw redirect(`/pages/seelengespraech${url.search}`, 301);
}

export default function SeelengespraechProdukt() {
  return null;
}
