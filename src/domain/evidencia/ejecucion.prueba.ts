import { describe, expect, it } from 'vitest';
import {
  conComentarios,
  defectosDeEjecucion,
  defectosDeLaConfiguracion,
  lineasPedidas,
} from './ejecucion.ts';
import type { CarpetaDeEjecucion } from './ejecucion.ts';
import type {
  ConfiguracionDeEjecucion,
  DatoEnMemoria,
  Ejecucion,
  InstanteDeEjecucion,
  ManifiestoDeEjemplo,
} from './evidencia.ts';

const CODIGO = [
  '#include <stdio.h>',
  '',
  'int main(void) {',
  '    // region: bucle',
  '    for (int i = 0; i < 2; i++)',
  '        puts("hola");',
  '    // endregion',
  '    puts("adiós");',
  '}',
  '',
].join('\n');

const manifiesto = (
  ejecucion: Partial<ConfiguracionDeEjecucion> | null = {},
  resto: Partial<ManifiestoDeEjemplo> = {},
): ManifiestoDeEjemplo => ({
  id: 'prueba/hola',
  titulo: 'Hola',
  archivos: ['hola.c'],
  pasos: [{ id: 'ejecutar', titulo: 'Ejecutar', orden: './hola', espera: { clase: 'exito' } }],
  determinista: true,
  ...(ejecucion === null ? {} : { ejecucion: { lenguaje: 'c', programa: './hola', ...ejecucion } }),
  ...resto,
});

const instante = (linea: number | null, cambios: Partial<InstanteDeEjecucion> = {}): InstanteDeEjecucion => ({
  hilos: [
    {
      id: 'hilo-1',
      nombre: 'principal',
      archivo: 'hola.c',
      linea,
      pila: [{ id: 'marco-1', funcion: 'main', linea: linea ?? 6, datos: [] }],
    },
  ],
  regiones: [],
  dinamica: [],
  salida: '',
  comentario: null,
  ...cambios,
});

const HUELLAS = { manifiesto: 'm', archivos: [{ nombre: 'hola.c', huella: 'h' }] };
const grabada = (cambios: Partial<Ejecucion> = {}): Ejecucion => ({
  id: 'prueba/hola',
  huella: 'actual',
  huellas: HUELLAS,
  generado: '2026-12-21T00:00:00.000Z',
  herramientas: { gdb: 'GNU gdb 17.1' },
  instantes: [instante(3), instante(5), instante(6), instante(8)],
  desenlace: { clase: 'termina', codigo: 0 },
  ...cambios,
});
const carpeta = (cambios: Partial<CarpetaDeEjecucion> = {}): CarpetaDeEjecucion => ({
  id: 'prueba/hola',
  manifiesto: manifiesto(),
  fuentes: new Map([['hola.c', CODIGO]]),
  ejecucion: { estado: 'leido', valor: grabada() },
  huella: { valor: 'actual', fuentes: HUELLAS },
  nombresDeLaMaquina: ['ana'],
  ...cambios,
});

describe('qué líneas se siguen', () => {
  it('sin región, todas', () => {
    expect(lineasPedidas(manifiesto(), carpeta().fuentes)).toBeNull();
    expect(lineasPedidas(manifiesto(null), carpeta().fuentes)).toBeNull();
  });

  it('con una región, solo las suyas y en su archivo', () => {
    const dos = new Map([
      ['otro.c', 'int otro;\n'],
      ['hola.c', CODIGO],
    ]);
    expect(lineasPedidas(manifiesto({ region: 'bucle' }), dos)).toEqual({ 'hola.c': [5, 6] });
  });
});

describe('lo que está mal en la configuración', () => {
  const defectos = (
    ejecucion: Partial<ConfiguracionDeEjecucion>,
    resto: Partial<ManifiestoDeEjemplo> = {},
    fuentes = carpeta().fuentes,
  ) => defectosDeLaConfiguracion(manifiesto(ejecucion, resto), fuentes);

  it('nada, si no se pide una ejecución o si está bien pedida', () => {
    expect(defectosDeLaConfiguracion(manifiesto(null), new Map())).toEqual([]);
    expect(
      defectos({ region: 'bucle', comentarios: [{ en: 'puts("adiós");', texto: 'Se despide.' }] }),
    ).toEqual([]);
  });

  it.each([
    ['python', 'nombres.py', 'python3'],
    ['java', 'Paso', 'java'],
    ['java', 'javac Paso.java', 'java'],
  ] as const)('en %s, «%s» no es la orden que lanza el programa', (lenguaje, programa, lanzador) => {
    expect(defectos({ lenguaje, programa })).toEqual([
      `«programa» tiene que ser la orden que lo lanza, que empieza por «${lanzador} »`,
    ]);
    expect(defectos({ lenguaje, programa: `${lanzador} ${programa}` })).toEqual([]);
  });

  it('una región que no marca ningún archivo', () => {
    expect(defectos({ region: 'nada' })).toEqual([
      'la ejecución pide la región «nada», que no marca ningún archivo del ejemplo',
    ]);
  });

  it('un comentario cuyo trozo no está, o está en dos líneas', () => {
    expect(defectos({ comentarios: [{ en: 'gets(', texto: 'x' }] })).toEqual([
      'el comentario de «gets(» no encuentra su línea: «gets(» no aparece en hola.c',
    ]);
    expect(defectos({ comentarios: [{ en: 'puts(', texto: 'x' }] })).toEqual([
      'el comentario de «puts(» no encuentra su línea: «puts(» aparece 2 veces en hola.c (líneas 6 y 8): alárgalo hasta que solo aparezca una',
    ]);
  });

  it('un trozo que se repite dentro de su línea sigue señalando una sola', () => {
    expect(
      defectos(
        { comentarios: [{ en: 'i', archivo: 'otro.c', texto: 'x' }] },
        { archivos: ['hola.c', 'otro.c'] },
        new Map([['otro.c', 'i = i + 1;\n']]),
      ),
    ).toEqual([]);
  });

  it('un comentario de un archivo que el ejemplo no tiene, o que está en dos', () => {
    expect(defectos({ comentarios: [{ en: 'puts', archivo: 'x.c', texto: 'x' }] })).toEqual([
      'el comentario de «puts» es de «x.c», que no está entre los archivos del ejemplo',
    ]);
    const dos = new Map([
      ['a.c', 'uno();\n'],
      ['b.c', 'uno();\n'],
    ]);
    expect(
      defectos({ comentarios: [{ en: 'uno();', texto: 'x' }] }, { archivos: ['a.c', 'b.c'] }, dos),
    ).toEqual(['el comentario de «uno();» puede ser de a.c o de b.c: di de cuál con «archivo»']);
  });

  it('una ruta de esta máquina en las órdenes', () => {
    expect(defectos({ preparar: 'gcc /home/usuario/x.c' })).toEqual([
      'la ejecución usa una ruta de esta máquina («/home/usuario/»): dentro del aislamiento solo existe la carpeta del ejemplo',
    ]);
  });
});

describe('los comentarios se ponen al leer', () => {
  const comentarios = [{ en: 'puts("hola");', texto: 'Escribe.' }];

  it('en todos los instantes en que el programa está en esa línea', () => {
    const puesta = conComentarios(
      grabada({ instantes: [instante(5), instante(6), instante(6)] }),
      manifiesto({ comentarios }),
      carpeta().fuentes,
    );
    expect(puesta.instantes.map(({ comentario }) => comentario)).toEqual([null, 'Escribe.', 'Escribe.']);
  });

  it('no en la misma línea de otro archivo ni mientras el hilo espera', () => {
    const [hilo] = instante(6).hilos;
    const puesta = conComentarios(
      grabada({ instantes: [instante(6, { hilos: [{ ...hilo, archivo: 'otro.c' }] }), instante(null)] }),
      manifiesto({ comentarios }),
      carpeta().fuentes,
    );
    expect(puesta.instantes.map(({ comentario }) => comentario)).toEqual([null, null]);
  });
});

describe('lo que impide fiarse de una ejecución guardada', () => {
  const rehaz = '«pnpm ejecuciones prueba/hola»';
  const defectos = (cambios: Partial<CarpetaDeEjecucion>) => defectosDeEjecucion(carpeta(cambios));
  const con = (cambios: Partial<Ejecucion>) =>
    defectos({ ejecucion: { estado: 'leido', valor: grabada(cambios) } });

  it('nada, si está al día o si ni se pide ni está', () => {
    expect(defectos({})).toEqual([]);
    expect(defectos({ manifiesto: manifiesto(null), ejecucion: { estado: 'falta' } })).toEqual([]);
  });

  it('falta, no se puede leer, es de otro ejemplo o sobra', () => {
    expect(defectos({ ejecucion: { estado: 'falta' } })).toEqual([
      `falta ejecucion.json: genéralo con ${rehaz}`,
    ]);
    expect(defectos({ ejecucion: { estado: 'ilegible', motivo: 'roto' } })).toEqual([
      `ejecucion.json no se puede leer (roto): vuelve a generarlo con ${rehaz}`,
    ]);
    expect(con({ id: 'prueba/otro' })).toEqual([
      `ejecucion.json es de «prueba/otro»: vuelve a generarlo con ${rehaz}`,
    ]);
    expect(defectos({ manifiesto: manifiesto(null) })).toEqual([
      'hay un ejecucion.json, pero el manifiesto no pide ninguna ejecución: bórralo o escribe la clave «ejecucion»',
    ]);
  });

  it('es de una versión anterior, y dice qué ha cambiado', () => {
    expect(
      con({
        huella: 'vieja',
        huellas: { manifiesto: 'm', archivos: [{ nombre: 'hola.c', huella: 'antes' }] },
      }),
    ).toEqual([
      `ejecucion.json es de una versión anterior del ejemplo (ha cambiado hola.c): vuelve a generarlo con ${rehaz}`,
    ]);
  });

  it('la configuración está mal, y entonces no se mira más', () => {
    expect(defectos({ manifiesto: manifiesto({ region: 'nada' }), ejecucion: { estado: 'falta' } })).toEqual([
      'la ejecución pide la región «nada», que no marca ningún archivo del ejemplo',
    ]);
  });

  it('un comentario de una línea por la que el programa no pasa', () => {
    expect(
      defectos({ manifiesto: manifiesto({ comentarios: [{ en: 'int main', texto: 'Empieza.' }] }) }),
    ).toEqual([]);
    expect(
      defectos({ manifiesto: manifiesto({ comentarios: [{ en: '#include', texto: 'Empieza.' }] }) }),
    ).toEqual([
      'el comentario de «#include» no se verá nunca: el programa no se para en esa línea (hola.c, 1)',
    ]);
  });

  it('delata la máquina en la que se grabó', () => {
    expect(con({ instantes: [instante(3, { salida: 'soy ana\n' })] })).toEqual([
      `ejecucion.json guarda el nombre «ana», que es de esta máquina: vuelve a generarlo con ${rehaz}`,
    ]);
    expect(
      con({
        instantes: [
          instante(3, {
            dinamica: [
              {
                id: 'bloque-1',
                bytes: 4,
                estado: 'reservado',
                contenido: [
                  {
                    id: 'bloque-1/0',
                    nombre: 'bloque 1',
                    tipo: 'long',
                    desplazamiento: 0,
                    bytes: 8,
                    valor: '0x7ffff7e81000',
                    representacion: null,
                    partes: [],
                    apuntaA: null,
                    estado: 'vivo',
                  },
                ],
              },
            ],
          }),
        ],
      }),
    ).toEqual([
      `ejecucion.json guarda la dirección de memoria 0x7ffff7e81000, que cambia en cada ejecución: vuelve a generarlo con ${rehaz}`,
    ]);
  });

  const conDatos = (...datos: readonly DatoEnMemoria[]): readonly string[] => {
    const [hilo] = instante(3).hilos;
    const pila = [{ id: 'marco-1', funcion: 'main', linea: 3, datos }];
    return con({ instantes: [instante(3), instante(5, { hilos: [{ ...hilo, pila }] })] });
  };
  const numero: DatoEnMemoria = {
    id: 'marco-1/n:4',
    nombre: 'n',
    tipo: 'int',
    desplazamiento: -8,
    bytes: 4,
    valor: '1',
    representacion: '01000000',
    partes: [],
    apuntaA: null,
    estado: 'vivo',
  };

  it('dos datos con el mismo identificador se confundirían', () => {
    expect(conDatos(numero, { ...numero, valor: '2' })).toEqual([
      `en el instante 2, hay dos datos con el identificador «marco-1/n:4»: vuelve a generarlo con ${rehaz}`,
    ]);
    expect(conDatos(numero, { ...numero, id: 'marco-1/m:4' })).toEqual([]);
  });

  it('un puntero señala una pieza que no existe en su instante', () => {
    const suelto = {
      id: 'marco-1/p:4',
      nombre: 'p',
      tipo: 'int *',
      desplazamiento: -8,
      bytes: 8,
      valor: '‹A›',
      representacion: null,
      partes: [],
      apuntaA: 'marco-9/x:4',
      estado: 'vivo' as const,
    };
    expect(conDatos(suelto)).toEqual([
      `en el instante 2, «marco-1/p:4» apunta a «marco-9/x:4», que no existe: vuelve a generarlo con ${rehaz}`,
    ]);
  });
});
