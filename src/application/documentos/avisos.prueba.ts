import { describe, expect, it } from 'vitest';
import { sinAvisos } from './avisos.ts';

describe('lo que una página guardada haría nada más abrirse', () => {
  it.each([
    ['<link rel="preconnect" href="https://a.org">', '<link _el="preconnect" href="https://a.org">'],
    ['<LINK\n  HREF=//a.org\n  REL=dns-prefetch>', '<LINK\n  HREF=//a.org\n  _EL=dns-prefetch>'],
    ['<link/rel=prerender/href=//a.org>', '<link/_el=prerender/href=//a.org>'],
    ["<link rel = 'prefetch' href='//a.org'/>", "<link _el = 'prefetch' href='//a.org'/>"],
    ['<iframe title="a > b" src="//a.org"></iframe>', '<iframe title="a > b" _rc="//a.org"></iframe>'],
    ['<iframe srcdoc="<p>x</p>"></iframe>', '<iframe _rcdoc="<p>x</p>"></iframe>'],
    ['<frameset><frame src=//a.org></frameset>', '<frameset><frame _rc=//a.org></frameset>'],
    // Una comilla suelta dentro de un valor sin comillas no abre nada: la etiqueta acaba en el primer «>».
    ['<link title=5" rel=preconnect href=//a.org>', '<link title=5" _el=preconnect href=//a.org>'],
    ['<link title= rel=preconnect>', '<link title= rel=preconnect>'],
    ['<link hidden rel=preconnect>', '<link hidden _el=preconnect>'],
    ['<link =rel rel=preconnect>', '<link =rel _el=preconnect>'],
    ['<link rel=preconnect rel=icon>', '<link _el=preconnect _el=icon>'],
  ])('%s queda sin efecto', (pagina, servida) => {
    expect(sinAvisos(pagina)).toBe(servida);
  });

  it.each([
    '',
    'texto con <, rel=preconnect y <link',
    '<p rel="preconnect" src="x">hola</p>',
    '<linked rel=preconnect>',
    '<iframes src=x>',
    '<link data-rel=preconnect href="?rel=1&src=2">',
    '<img src="data:image/gif;base64,R0">',
    '<a href="https://a.org" rel="nofollow">un enlace se pulsa o no</a>',
    '&lt;link rel="preconnect"&gt;',
  ])('%s se queda como está', (pagina) => {
    expect(sinAvisos(pagina)).toBe(pagina);
  });

  it('una etiqueta sin cerrar no llega a serlo, y no detiene a las demás', () => {
    expect(sinAvisos('<link rel=icon><link title="abierta rel=icon>')).toBe(
      '<link _el=icon><link title="abierta rel=icon>',
    );
    expect(sinAvisos('<link rel')).toBe('<link _el');
  });
});
