import { describe, expect, it } from 'vitest';
import { documentoPedido, esAnfitrionLocal, leerPedido, loPideElLibro } from './pedido.ts';

describe('la dirección de una petición', () => {
  it.each([
    ['/', { ruta: '', carpeta: true, consulta: '' }],
    ['/?q=1', { ruta: '', carpeta: true, consulta: '?q=1' }],
    ['/capitulos/', { ruta: 'capitulos', carpeta: true, consulta: '' }],
    ['/a/b.html', { ruta: 'a/b.html', carpeta: false, consulta: '' }],
    ['/a/b.html?x=/../y?z', { ruta: 'a/b.html', carpeta: false, consulta: '?x=/../y?z' }],
    ['/Tipado%20est%C3%A1tico/a+b.html', { ruta: 'Tipado estático/a+b.html', carpeta: false, consulta: '' }],
    ['/a/...b', { ruta: 'a/...b', carpeta: false, consulta: '' }],
  ])('%s', (direccion, pedido) => {
    expect(leerPedido(direccion)).toEqual(pedido);
  });

  it.each([
    ['sin barra inicial', 'a/b'],
    ['sin barra inicial, aunque al quitarle una letra valga', 'xa/b'],
    ['vacía', ''],
    ['de otro sitio', 'http://127.0.0.1/a'],
    ['de una sola red', '//ejemplo.org/a'],
    ['con un tramo vacío', '/a//b'],
    ['con dos barras al final', '/a//'],
    ['que sube', '/../a'],
    ['que sube dentro', '/a/../../b'],
    ['que sube y acaba en carpeta', '/a/../'],
    ['con un punto', '/./a'],
    ['que sube codificada', '/%2e%2e/a'],
    ['que sube a medias codificada', '/.%2E/a'],
    ['codificada dos veces', '/%252e%252e/a'],
    ['con la barra codificada', '/a%2fb'],
    ['con la barra codificada en un solo tramo', '/x/a%2fb'],
    ['con la barra codificada tras subir', '/..%2f..%2fetc%2fpasswd'],
    ['con barra invertida', '/a\\b'],
    ['con la barra invertida codificada', '/..%5c..%5cb'],
    ['con un byte nulo', '/a%00.pdf'],
    ['con un salto de línea', '/a%0ab'],
    ['con un tanto por ciento suelto', '/a%b'],
    ['con UTF-8 roto', '/%ff'],
    ['con UTF-8 alargado, que otros leen como un punto', '/%c0%ae%c0%ae/a'],
    ['con unidad de disco', '/C:/a'],
  ])('rechaza la dirección %s', (_, direccion) => {
    expect(leerPedido(direccion)).toBeNull();
  });
});

describe('el documento que se pide', () => {
  const pedido = (ruta: string, carpeta = false) => ({ ruta, carpeta, consulta: '' });

  it('es lo que va detrás de «documentos»', () => {
    expect(documentoPedido(pedido('documentos/01_a/uno.pdf'), '/')).toBe('01_a/uno.pdf');
    expect(documentoPedido(pedido('estratos/documentos/uno.pdf'), '/estratos')).toBe('uno.pdf');
    expect(documentoPedido(pedido('estratos/documentos/uno.pdf'), '/estratos/')).toBe('uno.pdf');
  });

  it('una carpeta de documentos no es ninguno', () => {
    expect(documentoPedido(pedido('documentos/01_a', true), '/')).toBe('01_a/');
  });

  it('lo que no empieza así no pide un documento', () => {
    for (const ruta of ['documentos', 'documentos.html', 'biblioteca/documentos/uno.pdf', ''])
      expect(documentoPedido(pedido(ruta), '/')).toBeNull();
    expect(documentoPedido(pedido('documentos/uno.pdf'), '/estratos')).toBeNull();
  });
});

describe('quién ha hecho que se pida algo', () => {
  const ANFITRION = '127.0.0.1:4401';

  it('el lector, el propio libro y quien no es un navegador', () => {
    for (const cabeceras of [
      {},
      { origin: `http://${ANFITRION}` },
      { origin: 'HTTP://127.0.0.1:4401' },
      { 'sec-fetch-site': 'none', 'sec-fetch-dest': 'document' },
      { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' },
    ])
      expect(loPideElLibro(cabeceras, ANFITRION), JSON.stringify(cabeceras)).toBe(true);
    expect(loPideElLibro({ origin: 'http://localhost:4401' }, 'LocalHost:4401')).toBe(true);
  });

  it('otro sitio puede traer al lector con un enlace', () => {
    expect(loPideElLibro({ 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'document' }, ANFITRION)).toBe(
      true,
    );
  });

  it.each([
    { origin: 'https://ejemplo.org' },
    { origin: 'null' },
    { origin: '' },
    { origin: `https://${ANFITRION}` },
    { origin: 'http://127.0.0.1' },
    { origin: 'http://127.0.0.1:4402' },
    { origin: 'http://localhost:4401' },
    { origin: `http://${ANFITRION}.ejemplo.org` },
    { origin: 'https://ejemplo.org', 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'document' },
    { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'empty' },
    { 'sec-fetch-site': 'same-site', 'sec-fetch-dest': 'image' },
    { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'iframe' },
    { 'sec-fetch-site': 'cross-site' },
  ])('otro sitio no: %j', (cabeceras) => {
    expect(loPideElLibro(cabeceras, ANFITRION)).toBe(false);
  });
});

describe('el anfitrión de una petición', () => {
  it.each(['127.0.0.1:4401', 'localhost:4401', 'LOCALHOST:4401'])('%s es esta máquina', (anfitrion) => {
    expect(esAnfitrionLocal(anfitrion, 4401)).toBe(true);
  });

  it('en el puerto 80 puede faltar el puerto', () => {
    expect(esAnfitrionLocal('localhost', 80)).toBe(true);
    expect(esAnfitrionLocal('127.0.0.1', 80)).toBe(true);
    expect(esAnfitrionLocal('localhost', 4401)).toBe(false);
    expect(esAnfitrionLocal('ejemplo.org', 80)).toBe(false);
    expect(esAnfitrionLocal(undefined, 80)).toBe(false);
  });

  it.each([
    undefined,
    '',
    'ejemplo.org',
    'ejemplo.org:4401',
    '127.0.0.1:4402',
    '127.0.0.1.ejemplo.org:4401',
    'localhost:4401.ejemplo.org',
    '127.0.0.1:4401 ',
    '0.0.0.0:4401',
    '[::1]:4401',
  ])('%s no lo es', (anfitrion) => {
    expect(esAnfitrionLocal(anfitrion, 4401)).toBe(false);
  });
});
