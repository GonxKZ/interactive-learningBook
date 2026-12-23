import { describe, expect, it } from 'vitest';
import { escribirDireccion, leerDireccion, leerObra } from './direccion.ts';
import { FILTRO_INICIAL, SIN_SELECCION } from './filtro.ts';
import type { Filtro, Universo } from './filtro.ts';

const universo: Universo = {
  opciones: {
    carpeta: ['01', '12', '16'],
    tipo: ['libro', 'articulo', 'comercial'],
    nivel: ['introductorio', 'avanzado'],
    acceso: ['obra-abierta', 'referencia-comercial'],
    licencia: ['mit', 'cc-by'],
    tema: ['concurrency-and-memory-models'],
    ruta: ['1', '5'],
    capitulo: ['cache', 'tlb'],
  },
  anios: { desde: 1936, hasta: 2026 },
};

const filtro: Filtro = {
  texto: 'lamport 1978',
  selecciones: { ...SIN_SELECCION, carpeta: ['12', '16'], tipo: ['articulo'], ruta: ['5'] },
  anios: { desde: 1970, hasta: 1990 },
  orden: 'titulo',
};
const direccion = '?q=lamport+1978&carpeta=12,16&tipo=articulo&ruta=5&desde=1970&hasta=1990&orden=titulo';

describe('el filtro en la dirección de la página', () => {
  it('se escribe con nombres legibles y en un orden fijo', () => {
    expect(escribirDireccion(filtro)).toBe(direccion);
  });

  it('y se lee de vuelta', () => {
    expect(leerDireccion(direccion, universo)).toEqual(filtro);
    expect(leerDireccion(direccion.slice(1), universo)).toEqual(filtro);
  });

  it('el filtro inicial no ensucia la dirección', () => {
    expect(escribirDireccion(FILTRO_INICIAL)).toBe('');
    expect(leerDireccion('', universo)).toEqual(FILTRO_INICIAL);
    expect(leerDireccion('?', universo)).toEqual(FILTRO_INICIAL);
  });

  it('codifica lo que no puede ir tal cual', () => {
    const conSignos: Filtro = { ...FILTRO_INICIAL, texto: 'c++ & más=sí' };
    const escrita = escribirDireccion(conSignos);
    expect(escrita).toBe('?q=c%2B%2B+%26+m%C3%A1s%3Ds%C3%AD');
    expect(leerDireccion(escrita, universo)).toEqual(conSignos);
  });

  it('acepta los espacios como + o como %20', () => {
    expect(leerDireccion('?q=dos%20palabras', universo).texto).toBe('dos palabras');
    expect(leerDireccion('?q=dos+palabras', universo).texto).toBe('dos palabras');
  });

  it('junta un parámetro repetido, como lo envía un formulario con casillas', () => {
    expect(leerDireccion('?carpeta=16&carpeta=01&carpeta=16', universo).selecciones.carpeta).toEqual([
      '01',
      '16',
    ]);
  });

  it('lee sin atascarse una dirección con el mismo parámetro cien mil veces', () => {
    const repetida = `?${Array.from({ length: 100_000 }, (_, i) => `carpeta=${i % 2 === 0 ? '16' : '01'}`).join('&')}`;
    // Si costara el cuadrado, serían diez mil millones de pasos y se pasaría del límite de Vitest.
    expect(leerDireccion(repetida, universo).selecciones.carpeta).toEqual(['01', '16']);
  });

  it('descarta lo que no entiende sin perder lo demás', () => {
    const leido = leerDireccion(
      '?tipo=novela,libro&color=rojo&orden=azar&q=%E0%A4%A&nivel=avanzado',
      universo,
    );
    expect(leido).toEqual({
      ...FILTRO_INICIAL,
      selecciones: { ...SIN_SELECCION, tipo: ['libro'], nivel: ['avanzado'] },
    });
  });

  it('con un solo extremo de años, el otro es el del catálogo', () => {
    expect(leerDireccion('?desde=2000', universo).anios).toEqual({ desde: 2000, hasta: 2026 });
    expect(leerDireccion('?hasta=1950', universo).anios).toEqual({ desde: 1936, hasta: 1950 });
    expect(leerDireccion('?desde=2100', universo).anios).toEqual({ desde: 2100, hasta: 2100 });
    expect(leerDireccion('?hasta=1900', universo).anios).toEqual({ desde: 1900, hasta: 1900 });
    expect(leerDireccion('?desde=dosmil', universo).anios).toBeNull();
    expect(leerDireccion('?desde=1e3', universo).anios).toBeNull();
  });

  it('escribir nunca falla, ni con un carácter partido', () => {
    const roto: Filtro = {
      ...FILTRO_INICIAL,
      texto: 'a\uD800b',
      selecciones: { ...SIN_SELECCION, tipo: ['\uDC00'] },
    };
    expect(escribirDireccion(roto)).toBe('?q=a%EF%BF%BDb&tipo=%EF%BF%BD');
  });

  it('el orden por defecto no se escribe', () => {
    expect(escribirDireccion({ ...FILTRO_INICIAL, orden: 'anio' })).toBe('');
    expect(escribirDireccion({ ...FILTRO_INICIAL, orden: 'lectura' })).toBe('?orden=lectura');
  });
});

describe('la obra que se mira en el mapa, en la dirección', () => {
  it('va detrás del filtro, y sola si no hay filtro', () => {
    expect(escribirDireccion(filtro, 'lamport-1978')).toBe(`${direccion}&obra=lamport-1978`);
    expect(escribirDireccion(FILTRO_INICIAL, 'lamport-1978')).toBe('?obra=lamport-1978');
    expect(escribirDireccion(FILTRO_INICIAL, null)).toBe('');
  });

  it('se lee de vuelta, sin tocar el filtro', () => {
    const escrita = escribirDireccion(filtro, '16_pap 2012&x');
    expect(leerObra(escrita)).toBe('16_pap 2012&x');
    expect(leerDireccion(escrita, universo)).toEqual(filtro);
  });

  it('si viene repetida vale la última, y vacía o ausente es ninguna', () => {
    expect(leerObra('?obra=a&obra=b')).toBe('b');
    expect(leerObra('?obra=')).toBeNull();
    expect(leerObra('')).toBeNull();
  });
});
