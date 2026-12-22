import { describe, expect, it } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { hallazgo } from './_pruebas/hallazgos.ts';
import type { Hallazgo } from './buscador.ts';
import type { Orden } from './ordenes.ts';
import {
  POR_CAJON,
  abrirPaleta,
  anuncioDe,
  consultaDe,
  esperando,
  fichaElegida,
  seguirPaleta,
  separadoresDe,
} from './paleta.ts';
import type { Paleta, SucesoDePaleta } from './paleta.ts';

const TEMA: Orden = { id: 'tema', titulo: 'Cambiar de tema', detalle: '', tecla: 't', otras: [] };
const SOLO_LAMINAS: Orden = {
  id: 'solo-laminas',
  titulo: 'Buscar solo en las láminas',
  detalle: '',
  tecla: null,
  otras: ['tlb'],
  cajon: 'laminas',
};
const RECIENTE = { elemento: 'termino:raii', titulo: 'RAII', contexto: 'Término' } as const;

const enReposo = abrirPaleta({ ordenes: [TEMA, SOLO_LAMINAS], recientes: [RECIENTE] });
const seguir = (paleta: Paleta, ...sucesos: readonly SucesoDePaleta[]): Paleta =>
  sucesos.reduce(seguirPaleta, paleta);
const escribir = (texto: string): SucesoDePaleta => ({ tipo: 'escribir', texto });
const nombres = (turno: number, ...elementos: readonly Elemento[]): SucesoDePaleta => ({
  tipo: 'nombres',
  turno,
  hallazgos: elementos.map((elemento) => hallazgo(elemento)),
});
const delTexto = (turno: number, ...hallazgos: readonly Hallazgo[]): SucesoDePaleta => ({
  tipo: 'texto-completo',
  turno,
  hallazgos,
});
/** Lo que se ve: el nombre de cada separador y las claves de sus fichas. */
const ver = (paleta: Paleta): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(
    separadoresDe(paleta).map(({ nombre, fichas }) => [nombre, fichas.map(({ clave }) => clave)]),
  );
const enUnTexto = (elemento: Elemento): Hallazgo => hallazgo(elemento, { coincidencia: 'texto' });

describe('antes de escribir', () => {
  it('enseña lo último que se buscó y lo que se puede pedir, sin buscar nada', () => {
    expect(ver(enReposo)).toEqual({
      'Lo último que buscaste': ['termino:raii'],
      'También puedes': ['orden:tema'],
      'Buscar solo en': ['orden:solo-laminas'],
    });
    const [, , donde] = separadoresDe(enReposo);
    expect(donde?.fichas).toMatchObject([{ orden: { titulo: 'las láminas', cajon: 'laminas' } }]);
    expect(consultaDe(enReposo)).toBeNull();
    expect(esperando(enReposo)).toBe(false);
    expect(anuncioDe(enReposo)).toBe('');
  });

  it('sin nada reciente ni órdenes no hay separadores vacíos', () => {
    const vacia = abrirPaleta({ ordenes: [], recientes: [] });
    expect(ver(vacia)).toEqual({});
    expect(fichaElegida(vacia)).toBeNull();
    expect(fichaElegida(seguir(vacia, { tipo: 'mover', pasos: 1 }))).toBeNull();
    expect(fichaElegida(seguir(vacia, { tipo: 'saltar', pasos: 1 }))).toBeNull();
  });
});

describe('al escribir', () => {
  it('se busca lo escrito, y hasta que contestan sigue a la vista lo de antes', () => {
    const una = seguir(enReposo, escribir('tl'), nombres(1, 'termino:tlb'));
    const otra = seguir(una, escribir('tlb'));
    expect(consultaDe(otra)).toEqual({ texto: 'tlb', clases: [], maximo: 60 });
    expect(esperando(otra)).toBe(true);
    expect(ver(otra)['Términos']).toEqual(['termino:tlb']);
    expect(esperando(seguir(otra, nombres(2)))).toBe(false);
  });

  it('una respuesta que llega tarde no pisa a una más nueva', () => {
    const paleta = seguir(enReposo, escribir('t'), escribir('tl'), nombres(2, 'termino:tlb'));
    expect(seguir(paleta, nombres(1, 'termino:tomasulo'))).toBe(paleta);
    expect(seguir(paleta, delTexto(1, enUnTexto('capitulo:tomasulo')))).toBe(paleta);
  });

  it('una respuesta que llega cuando ya no se busca nada tampoco', () => {
    const borrada = seguir(enReposo, escribir('tlb'), escribir('  '), nombres(1, 'termino:tlb'));
    expect(ver(borrada)).toEqual(ver(enReposo));
    expect(consultaDe(borrada)).toBeNull();
  });

  it('si llegan más nombres para lo mismo, lo que se ve no cambia de orden', () => {
    const paleta = seguir(
      enReposo,
      escribir('cache'),
      nombres(1, 'termino:cache', 'capitulo:cache'),
      nombres(1, 'seccion:cache#medir', 'capitulo:cache', 'termino:cache', 'recurso:07-drepper'),
    );
    expect(ver(paleta)).toEqual({
      Términos: ['termino:cache'],
      Capítulos: ['capitulo:cache', 'seccion:cache#medir'],
      Biblioteca: ['recurso:07-drepper'],
    });
  });

  it('lo encontrado en el texto para lo anterior se quita al llegar los nombres nuevos', () => {
    const una = seguir(
      enReposo,
      escribir('tl'),
      nombres(1, 'termino:tlb'),
      delTexto(1, enUnTexto('capitulo:tlb')),
      escribir('tlb'),
    );
    expect(Object.keys(ver(una))).toContain('En el texto');
    expect(Object.keys(ver(seguir(una, nombres(2, 'termino:tlb'))))).not.toContain('En el texto');
  });

  it('escribir lo mismo no vuelve a buscar', () => {
    const paleta = seguir(enReposo, escribir('tlb'));
    expect(seguir(paleta, escribir('tlb'))).toBe(paleta);
  });
});

describe('qué se ve', () => {
  it('las órdenes van detrás del primer cajón, y lo encontrado en el texto al final y sin repetir', () => {
    const paleta = seguir(
      enReposo,
      escribir('tlb'),
      delTexto(1, enUnTexto('capitulo:tlb'), enUnTexto('seccion:paginacion#tres')),
      nombres(1, 'termino:tlb', 'capitulo:tlb'),
    );
    expect(ver(paleta)).toEqual({
      Términos: ['termino:tlb'],
      Órdenes: ['orden:solo-laminas'],
      Capítulos: ['capitulo:tlb'],
      'En el texto': ['seccion:paginacion#tres'],
      Biblioteca: ['mas:biblioteca'],
    });
    expect(Object.keys(ver(paleta))).toEqual([
      'Términos',
      'Órdenes',
      'Capítulos',
      'En el texto',
      'Biblioteca',
    ]);
  });

  it('una orden sale aunque no haya nada más', () => {
    const paleta = seguir(enReposo, escribir('cambiar'), nombres(1));
    expect(ver(paleta)).toEqual({ Órdenes: ['orden:tema'], Biblioteca: ['mas:biblioteca'] });
  });

  it('al final se puede seguir buscando en la biblioteca, si no han salido ya sus obras', () => {
    const buscando = seguir(enReposo, escribir('tlb'));
    expect(ver(buscando)).not.toHaveProperty('Biblioteca');
    expect(ver(seguir(buscando, nombres(1)))['Biblioteca']).toEqual(['mas:biblioteca']);
    expect(ver(seguir(buscando, nombres(1, 'recurso:x')))['Biblioteca']).toEqual(['recurso:x']);
    const enLaminas = seguir(buscando, { tipo: 'filtrar', cajon: 'laminas' }, nombres(2));
    expect(ver(enLaminas)).toEqual({});
  });

  it('con «>» delante solo hay órdenes y no se busca nada', () => {
    const paleta = seguir(enReposo, escribir('tlb'), nombres(1, 'termino:tlb'), escribir('>'));
    expect(consultaDe(paleta)).toBeNull();
    expect(esperando(paleta)).toBe(false);
    expect(ver(paleta)).toEqual({ Órdenes: ['orden:tema', 'orden:solo-laminas'] });
  });

  it('un cajón en el que no caben todas ofrece ver más', () => {
    const muchos = Array.from({ length: POR_CAJON + 1 }, (_, i): Elemento => `termino:t${i}`);
    const paleta = seguir(enReposo, escribir('t'), nombres(1, ...muchos));
    expect(ver(paleta)['Términos']).toEqual([...muchos.slice(0, POR_CAJON), 'mas:terminos']);
    expect(seguir(enReposo, escribir('t'), nombres(1, ...muchos.slice(1)))).not.toMatchObject({
      montones: [{ hayMas: true }],
    });
  });
});

describe('buscar solo en un cajón', () => {
  const muchas = Array.from({ length: 12 }, (_, i): Elemento => `pieza:lam-tlb#p${i}`);

  it('pide solo sus clases y las enseña todas', () => {
    const paleta = seguir(enReposo, escribir('tlb'), nombres(1, 'termino:tlb'), {
      tipo: 'filtrar',
      cajon: 'laminas',
    });
    expect(consultaDe(paleta)).toEqual({
      texto: 'tlb',
      clases: ['lamina', 'pieza', 'diseccion'],
      maximo: 60,
    });
    const contestada = seguir(paleta, nombres(2, ...muchas), delTexto(2, enUnTexto('capitulo:tlb')));
    expect(ver(contestada)).toEqual({ Láminas: muchas });
  });

  it('lo del texto sale si es de ese cajón', () => {
    const paleta = seguir(
      enReposo,
      escribir('tlb'),
      { tipo: 'filtrar', cajon: 'capitulos' },
      delTexto(2, enUnTexto('capitulo:tlb'), enUnTexto('termino:tlb')),
    );
    expect(ver(paleta)).toEqual({ 'En el texto': ['capitulo:tlb'] });
  });

  it('se quita con el mismo suceso, y elegir el que ya está no vuelve a buscar', () => {
    const filtrada = seguir(enReposo, escribir('tlb'), { tipo: 'filtrar', cajon: 'laminas' });
    expect(seguir(filtrada, { tipo: 'filtrar', cajon: 'laminas' })).toBe(filtrada);
    expect(consultaDe(seguir(filtrada, { tipo: 'filtrar', cajon: null }))?.clases).toEqual([]);
  });

  it('sin haber escrito nada, ni lo reciente ni las órdenes: falta decir qué se busca', () => {
    expect(ver(seguir(enReposo, { tipo: 'filtrar', cajon: 'laminas' }))).toEqual({});
  });
});

describe('la ficha elegida', () => {
  const con = seguir(
    enReposo,
    escribir('cache'),
    nombres(1, 'termino:a', 'termino:b', 'capitulo:c', 'recurso:d'),
  );
  const elegida = (paleta: Paleta): string | undefined => fichaElegida(paleta)?.clave;
  const mover = (pasos: number): SucesoDePaleta => ({ tipo: 'mover', pasos });
  const saltar = (pasos: 1 | -1): SucesoDePaleta => ({ tipo: 'saltar', pasos });

  it('es la primera hasta que el lector se mueve', () => {
    expect(elegida(con)).toBe('termino:a');
    expect(elegida(seguir(con, escribir('caches'), nombres(2, 'capitulo:c', 'termino:a')))).toBe(
      'capitulo:c',
    );
  });

  it('se mueve de ficha en ficha y da la vuelta por los dos lados', () => {
    expect(elegida(seguir(con, mover(1)))).toBe('termino:b');
    expect(elegida(seguir(con, mover(1), mover(1)))).toBe('capitulo:c');
    expect(elegida(seguir(con, mover(-1)))).toBe('recurso:d');
    expect(elegida(seguir(con, mover(-1), mover(1)))).toBe('termino:a');
  });

  it('salta de separador en separador', () => {
    expect(elegida(seguir(con, mover(1), saltar(1)))).toBe('capitulo:c');
    expect(elegida(seguir(con, saltar(1), saltar(1)))).toBe('recurso:d');
    expect(elegida(seguir(con, saltar(1), saltar(1), saltar(1)))).toBe('termino:a');
    expect(elegida(seguir(con, saltar(-1)))).toBe('recurso:d');
  });

  it('si el lector eligió una, sigue siendo esa aunque lleguen más', () => {
    const movida = seguir(con, mover(1), mover(1), nombres(1, 'termino:z', 'seccion:c#x'));
    expect(elegida(movida)).toBe('capitulo:c');
    expect(elegida(seguir(movida, delTexto(1, enUnTexto('seccion:q#r'))))).toBe('capitulo:c');
  });

  it('al escribir otra cosa se vuelve a empezar por la primera', () => {
    const otra = seguir(con, mover(1), escribir('caches'), nombres(2, 'capitulo:c', 'termino:b'));
    expect(elegida(otra)).toBe('capitulo:c');
  });

  it('se puede elegir señalándola, y señalar lo que no está no hace nada', () => {
    const senalada = seguir(con, { tipo: 'elegir', clave: 'recurso:d' });
    expect(elegida(senalada)).toBe('recurso:d');
    expect(seguir(senalada, { tipo: 'elegir', clave: 'recurso:d' })).toBe(senalada);
    expect(seguir(senalada, { tipo: 'elegir', clave: 'recurso:z' })).toBe(senalada);
  });
});

describe('lo que se anuncia a quien no ve la lista', () => {
  it('cuántos hay, sin contar «ver más»', () => {
    const buscando = seguir(enReposo, escribir('zzz'));
    expect(anuncioDe(buscando)).toBe('');
    expect(anuncioDe(seguir(buscando, nombres(1)))).toBe('Ningún resultado');
    expect(anuncioDe(seguir(buscando, nombres(1, 'termino:a')))).toBe('1 resultado');
    const muchos = Array.from({ length: POR_CAJON + 3 }, (_, i): Elemento => `termino:t${i}`);
    expect(anuncioDe(seguir(buscando, nombres(1, ...muchos)))).toBe(`${POR_CAJON} resultados`);
  });
});
