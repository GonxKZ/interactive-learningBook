import { describe, expect, it } from 'vitest';
import type { Elemento } from '../conexiones/conexiones.ts';
import { capitulo, volumen } from './_pruebas/plan.ts';
import { crearJuez, duenos } from './destinos.ts';
import type { Falta } from './destinos.ts';

const PLAN = [
  volumen(
    1,
    capitulo('pilas', {
      terminos: ['pila', 'marco-de-llamada'],
      laminas: ['lam-pila'],
      instrumentos: ['ins-pila'],
      rayosx: ['rx-llamada'],
      mitos: [6],
    }),
    capitulo('cache', { terminos: ['linea-de-cache'], laminas: ['lam-cache'], mitos: [18] }),
    capitulo('tlb', { terminos: ['tlb'], laminas: [] }),
  ),
];

const EXISTEN: readonly Elemento[] = [
  'capitulo:pilas',
  'capitulo:cache',
  'capitulo:tlb',
  'seccion:pilas#el-marco',
  'seccion:pilas#recursion',
  'lamina:lam-cache',
  'pieza:lam-cache#etiqueta',
  'diseccion:dis-static',
  'pieza:dis-static#palabra',
  'ejemplo:pilas/recursivo',
  'recurso:03-2018-ostep',
  'hito:ms-1960-algol60',
];

const juez = crearJuez({ plan: PLAN, elementos: new Set(EXISTEN), escritos: new Set(['pilas']) });
const desdePilas = (hacia: Elemento): Falta | null => juez(hacia, 'pilas');

describe('duenos', () => {
  it('dice qué capítulo hace cada cosa que los planes reparten', () => {
    expect([...duenos(PLAN)]).toEqual([
      ['termino:pila', 'pilas'],
      ['termino:marco-de-llamada', 'pilas'],
      ['lamina:lam-pila', 'pilas'],
      ['instrumento:ins-pila', 'pilas'],
      ['rayosx:rx-llamada', 'pilas'],
      ['mito:6', 'pilas'],
      ['termino:linea-de-cache', 'cache'],
      ['lamina:lam-cache', 'cache'],
      ['mito:18', 'cache'],
      ['termino:tlb', 'tlb'],
    ]);
  });
});

describe('lo que falta y es de otro', () => {
  it.each<[Elemento, string, string | null]>([
    ['termino:linea-de-cache', 'el término «linea-de-cache»', 'cache'],
    ['mito:18', 'el mito «18»', 'cache'],
    ['seccion:cache#tres-fallos', 'el apartado «tres-fallos» de «cache»', 'cache'],
    ['ejemplo:cache/recorrido', 'el ejemplo «cache/recorrido»', 'cache'],
    ['medicion:cache/recorrido', 'la medición «cache/recorrido»', 'cache'],
    ['laboratorio:lab02', 'el laboratorio «lab02»', null],
  ])('%s se espera sin más', (hacia, que, de) => {
    expect(desdePilas(hacia)).toEqual({
      clase: 'en-espera',
      que: `todavía no existe ${que}`,
      de,
    });
  });

  it('lo que nombra algo que no es de ningún capítulo también se espera', () => {
    expect(juez('termino:pila', null)).toEqual({
      clase: 'en-espera',
      que: 'todavía no existe el término «pila»',
      de: 'pilas',
    });
  });
});

describe('lo que falta y es del propio capítulo', () => {
  it.each<[Elemento, string, string]>([
    ['termino:marco-de-llamada', 'el término «marco-de-llamada»', 'contenido/ontologia/marco-de-llamada.ts'],
    ['mito:6', 'el mito «6»', 'contenido/mitos/06.ts'],
  ])('%s tenía que venir con el texto', (hacia, que, archivo) => {
    expect(desdePilas(hacia)).toEqual({
      clase: 'error',
      que: `falta ${que}, que es de este capítulo`,
      arreglo: `Va en ${archivo}`,
    });
  });

  it.each<[Elemento, string, string]>([
    ['lamina:lam-pila', 'la lámina «lam-pila»', 'contenido/laminas/lam-pila/lamina.ts'],
    ['instrumento:ins-pila', 'el instrumento «ins-pila»', 'src/domain/instrumentos/ins-pila/instrumento.ts'],
    ['rayosx:rx-llamada', 'la vista de rayos X «rx-llamada»', 'rayosx/rx-llamada/manifiesto.json'],
  ])('%s puede llegar en otra entrega', (hacia, que, archivo) => {
    expect(desdePilas(hacia)).toEqual({
      clase: 'por-hacer',
      que: `falta ${que}, que es de este capítulo`,
      arreglo: `Va en ${archivo}`,
    });
  });
});

describe('lo que está mal escrito', () => {
  it.each<[Elemento, string, string]>([
    ['capitulo:caches', 'no existe el capítulo «caches»', 'cache'],
    ['seccion:pila#el-marco', 'no existe el capítulo «pila»', 'pilas'],
    ['seccion:pilas#recursión', '«pilas» no tiene ningún apartado «recursión»', 'recursion'],
    ['termino:linea-cache', 'no existe el término «linea-cache»', 'linea-de-cache'],
    ['lamina:lam-pilas', 'no existe la lámina «lam-pilas»', 'lam-pila'],
    ['instrumento:ins-pilas', 'no existe el instrumento «ins-pilas»', 'ins-pila'],
    ['rayosx:rx-llamadas', 'no existe la vista de rayos X «rx-llamadas»', 'rx-llamada'],
    ['diseccion:dis-estatic', 'no existe la disección «dis-estatic»', 'dis-static'],
    ['pieza:lam-cache#etiquetas', '«lam-cache» no tiene ninguna pieza «etiquetas»', 'etiqueta'],
    ['pieza:dis-static#palabras', '«dis-static» no tiene ninguna pieza «palabras»', 'palabra'],
    ['ejemplo:pilas/recursiva', 'no existe el ejemplo «pilas/recursiva»', 'pilas/recursivo'],
    ['recurso:03-2018-ostp', 'no existe la obra «03-2018-ostp»', '03-2018-ostep'],
    ['hito:ms-1960-algol-60', 'no existe el hito «ms-1960-algol-60»', 'ms-1960-algol60'],
  ])('de %s se propone el nombre que más se parece', (hacia, que, bueno) => {
    expect(desdePilas(hacia)).toEqual({
      clase: 'error',
      que,
      arreglo: `Quizá querías escribir «${bueno}»`,
    });
  });

  it.each<[Elemento, string]>([
    ['capitulo:zzz', 'Los capítulos están en contenido/plan/'],
    ['termino:zzz', 'Si es nuevo, añádelo a «terminos» en el plan del capítulo que lo construye'],
    ['lamina:lam-zzz-zzz', 'Si es de este capítulo, añádela a «laminas» en su plan'],
    ['instrumento:ins-zzz-zzz', 'Si es de este capítulo, añádelo a «instrumentos» en su plan'],
    ['rayosx:rx-zzz-zzz', 'Si es de este capítulo, añádela a «rayosx» en su plan'],
    ['laboratorio:lab13', 'Van de lab01 a lab12'],
    ['mito:22', 'Van del 1 al 21, y cada uno está en «mitos» del plan del capítulo que lo desmiente'],
    ['mito:7', 'Van del 1 al 21, y cada uno está en «mitos» del plan del capítulo que lo desmiente'],
    ['ecuacion:ec-zzz', 'Si es de este capítulo, va en contenido/ecuaciones/ec-zzz.ts'],
    ['secuencia:sec-zzz', 'Si es de este capítulo, va en contenido/secuencias/sec-zzz.ts'],
    ['diseccion:dis-zzz-zzz', 'Si es de este capítulo, va en contenido/disecciones/dis-zzz-zzz.ts'],
    ['ejemplo:pilas/otra-cosa', 'Si es de este capítulo, va en ejemplos/pilas/otra-cosa/manifiesto.json'],
    ['medicion:pilas/otra-cosa', 'Si es de este capítulo, va en ejemplos/pilas/otra-cosa/medidas.json'],
    ['prediccion:pilas/zzz', 'Comprueba su id en el texto'],
    ['ejercicio:pilas/zzz', 'Comprueba su id en el texto'],
    ['recurso:zzz', 'Busca su identificador en datos/instantanea/'],
    ['hiperarista:he-zzz', 'Busca su identificador en datos/instantanea/'],
    ['ruta:track-zzz', 'Busca su identificador en datos/instantanea/'],
    ['carpeta:zzz', 'Busca su identificador en datos/instantanea/'],
    ['pieza:lam-cache#zzz', 'Sus piezas están en contenido/laminas/lam-cache/lamina.ts'],
    ['seccion:pilas#zzz', 'Sus apartados son: el-marco, recursion'],
  ])('si a %s no se parece nada, se dice dónde mirar', (hacia, arreglo) => {
    expect(desdePilas(hacia)).toMatchObject({ clase: 'error', arreglo });
  });

  it('un ejemplo que un capítulo ya escrito no tiene es una errata aunque lo cite otro', () => {
    expect(juez('ejemplo:pilas/recursiva', 'cache')).toEqual({
      clase: 'error',
      que: 'no existe el ejemplo «pilas/recursiva»',
      arreglo: 'Quizá querías escribir «pilas/recursivo»',
    });
  });

  it('un ejemplo que existe pero no se ha medido', () => {
    expect(desdePilas('medicion:pilas/recursivo')).toEqual({
      clase: 'error',
      que: 'el ejemplo «pilas/recursivo» no tiene medidas',
      arreglo: 'Escribe «medicion» en su manifiesto y guarda sus repeticiones en medidas.json',
    });
  });

  it('de un capítulo sin apartados se enlaza el capítulo; si tiene muchos, se enseñan ocho', () => {
    const anclas = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
    const con = (cuantos: number) =>
      crearJuez({
        plan: PLAN,
        elementos: new Set([
          'capitulo:pilas',
          ...anclas.slice(0, cuantos).map((ancla): Elemento => `seccion:pilas#${ancla}`),
        ]),
        escritos: new Set(['pilas']),
      })('seccion:pilas#recursion', 'cache');
    expect(con(0)).toMatchObject({ arreglo: 'Enlaza el capítulo entero, sin «a»' });
    expect(con(8)).toMatchObject({
      arreglo: 'Sus apartados son: uno, dos, tres, cuatro, cinco, seis, siete, ocho',
    });
    expect(con(9)).toMatchObject({
      arreglo: 'Sus apartados son: uno, dos, tres, cuatro, cinco, seis, siete, ocho…',
    });
  });
});

describe('lo que ya explica otra falta', () => {
  it('de una lámina o de una disección que no existen no se echan en falta las piezas', () => {
    expect(desdePilas('pieza:lam-pila#marco')).toBeNull();
    expect(desdePilas('pieza:dis-otra#marco')).toBeNull();
  });
});
