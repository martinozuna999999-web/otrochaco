// Preserve the shared legacy link for this statement only.
const slug = 'russo-velozo-nuestra-esperanza-es-mas-fuerte-que-la-creciente-2d6c15d9';

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if ((request.method === 'GET' || request.method === 'HEAD') &&
      url.pathname === '/noticia' && url.searchParams.get('slug') === slug) {
    return Response.redirect('https://otrochaco.com.ar/noticias/' + slug + '/', 302);
  }
  return next();
}
