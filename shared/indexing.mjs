export const currentMenu = '/gastronomia/#cardapio';

export function legacyRedirect(path) {
  switch (path.replace(/\/$/, '')) {
    case '/cardapio':
    case '/cardapio-2022.pdf':
      return currentMenu;
    case '/sobremesas':
      return '/gastronomia/#sobremesas';
    default:
      return undefined;
  }
}

export function isIndexablePath(path) {
  const route = '/' + path.replace(/^\/|\/$/g, '') + '/';
  return !legacyRedirect(path) &&
    !['/404.html/', '/evento/', '/celular/', '/m/', '/cardapiodigital/', '/delivery/',
      '/politica-de-privacidade/', '/politica-de-cookies/', '/termos-de-uso/'].includes(route) &&
    !/^\/(?:liberdade|m\/liberdade|indisponivel)\//.test(route) &&
    !/^\/delivery\/cardapio-202[12](?:-vegano)?\.pdf$/i.test(path) &&
    !/^\/cardapiodigital\/.*\.pdf$/i.test(path);
}
