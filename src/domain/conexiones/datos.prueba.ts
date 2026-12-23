import { describe, expect, test } from 'vitest';
import { CARPETAS } from '../compartido/identificadores.ts';
import { capitulo, volumen } from '../curriculo/_pruebas/plan.ts';
import type { Hipergrafo } from '../hipergrafo/hipergrafo.ts';
import type { Conexion } from './conexiones.ts';
import {
  aportaDiseccion,
  aportaEcuacion,
  aportaFicha,
  aportaLaboratorio,
  aportaHipergrafo,
  aportaLamina,
  aportaMito,
  aportaPlan,
  aportaSecuencia,
  aportaTermino,
} from './datos.ts';
import { diseccion, ecuacion, ficha, lamina, mito, pieza, secuencia, termino } from './_pruebas/datos.ts';

/** Las conexiones no tienen un orden que importe: se comparan ordenadas. */
function ordenadas(conexiones: readonly Conexion[]): readonly string[] {
  return conexiones.map(({ desde, motivo, hacia }) => `${desde} ${motivo} ${hacia}`).sort();
}

describe('aportaTermino', () => {
  test('crea su elemento y cita sus fuentes', () => {
    const { elementos, conexiones } = aportaTermino(termino());
    expect(elementos).toEqual(['termino:pila']);
    expect(ordenadas(conexiones)).toEqual(['termino:pila cita recurso:r-pila']);
  });

  test('lo que presupone lo requiere; el resto de vecinos solo los menciona', () => {
    const { conexiones } = aportaTermino(
      termino({
        vecinos: [
          { termino: 'memoria', vinculo: 'presupone', explicacion: 'Sin memoria no hay pila.' },
          { termino: 'monticulo', vinculo: 'se-distingue-de', explicacion: 'Otra zona.' },
          { termino: 'estructura-de-datos', vinculo: 'es-un', explicacion: 'Una estructura.' },
        ],
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'termino:pila cita recurso:r-pila',
      'termino:pila menciona termino:estructura-de-datos',
      'termino:pila menciona termino:monticulo',
      'termino:pila requiere termino:memoria',
    ]);
  });

  test('menciona los términos que enlaza su texto, salvo a sí mismo', () => {
    const { conexiones } = aportaTermino(
      termino({
        definicion: 'Zona de [[memoria]] que usa cada [[llamada|llamada a función]].',
        frontera: 'No es el [[monticulo]] ni otra [[pila]].',
        falsosAmigos: [
          { palabra: 'stack', idioma: 'en', aclaracion: 'También es una [[estructura-de-datos]].' },
        ],
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'termino:pila cita recurso:r-pila',
      'termino:pila menciona termino:estructura-de-datos',
      'termino:pila menciona termino:llamada',
      'termino:pila menciona termino:memoria',
      'termino:pila menciona termino:monticulo',
    ]);
  });

  test('en lo que dice de cada lenguaje, los corchetes del código no enlazan y los de la prosa sí', () => {
    const { conexiones } = aportaTermino(
      termino({
        lenguajes: {
          c: { como: 'Con un [[termino-que-no-existe]].', codigo: '[[nodiscard]] int leer(void);' },
          cpp: { como: 'Igual que en C.', codigo: '[[nodiscard]] int leer();' },
          java: { noExiste: 'Lo parecido es una [[anotacion]].' },
          python: { noExiste: 'No hay nada así.' },
          rust: { como: 'Con otra escritura.', codigo: '#[must_use]' },
          cuda: { como: 'Como en C++.' },
        },
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'termino:pila cita recurso:r-pila',
      'termino:pila menciona termino:anotacion',
      'termino:pila menciona termino:termino-que-no-existe',
    ]);
  });
});

describe('aportaMito', () => {
  test('crea su elemento, ejecuta su contraejemplo y cita sus fuentes', () => {
    const { elementos, conexiones } = aportaMito(mito({ verdad: 'Una [[variable]] nombra un [[objeto]].' }));
    expect(elementos).toEqual(['mito:6']);
    expect(ordenadas(conexiones)).toEqual([
      'mito:6 cita recurso:r-mito',
      'mito:6 ejecuta ejemplo:ambito/colgante',
      'mito:6 menciona termino:objeto',
      'mito:6 menciona termino:variable',
    ]);
  });
});

describe('aportaLamina', () => {
  test('crea la lámina y una pieza por cada una de las suyas, que contiene', () => {
    const { elementos, conexiones } = aportaLamina(
      lamina({ piezas: [pieza('nucleo'), pieza('l1d', { padre: 'nucleo' })] }),
    );
    expect(elementos).toEqual(['lamina:lam-cpu', 'pieza:lam-cpu#nucleo', 'pieza:lam-cpu#l1d']);
    expect(ordenadas(conexiones)).toEqual([
      'lamina:lam-cpu cita recurso:r-cpu',
      'lamina:lam-cpu contiene pieza:lam-cpu#l1d',
      'lamina:lam-cpu contiene pieza:lam-cpu#nucleo',
    ]);
  });

  test('cada pieza muestra su término, la explica su capítulo, menciona su hito y abre su lámina', () => {
    const { conexiones } = aportaLamina(
      lamina({
        piezas: [
          pieza('l1d', {
            termino: 'cache',
            capitulo: 'jerarquia-de-memoria',
            hito: 'ms-1965-wilkes-slave-memories',
            abre: 'lam-cache',
            cita: { recurso: 'r-l1', lugar: 'tabla 2' },
            cifras: [
              {
                nombre: 'tamaño',
                valor: '48 KiB',
                categoria: 'implementacion',
                cita: { recurso: 'r-cifra', lugar: 'p. 3' },
              },
            ],
          }),
        ],
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'capitulo:jerarquia-de-memoria explica pieza:lam-cpu#l1d',
      'lamina:lam-cpu cita recurso:r-cifra',
      'lamina:lam-cpu cita recurso:r-cpu',
      'lamina:lam-cpu cita recurso:r-l1',
      'lamina:lam-cpu contiene pieza:lam-cpu#l1d',
      'pieza:lam-cpu#l1d abre lamina:lam-cache',
      'pieza:lam-cpu#l1d menciona hito:ms-1965-wilkes-slave-memories',
      'pieza:lam-cpu#l1d muestra termino:cache',
    ]);
  });

  test('una relación con una pieza de otra lámina menciona esa pieza; las de dentro no añaden nada', () => {
    const { conexiones } = aportaLamina(
      lamina({
        piezas: [pieza('nucleo'), pieza('alu')],
        relaciones: [
          { tipo: 'alimenta', desde: 'alu', hacia: 'nucleo', explicacion: 'Entrega resultados.' },
          {
            tipo: 'alimenta',
            desde: 'nucleo',
            hacia: 'controlador',
            enLamina: 'lam-memoria',
            explicacion: 'Pide líneas a la [[memoria]].',
            cita: { recurso: 'r-relacion', lugar: '§2' },
          },
        ],
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'lamina:lam-cpu cita recurso:r-cpu',
      'lamina:lam-cpu cita recurso:r-relacion',
      'lamina:lam-cpu contiene pieza:lam-cpu#alu',
      'lamina:lam-cpu contiene pieza:lam-cpu#nucleo',
      'lamina:lam-cpu menciona termino:memoria',
      'pieza:lam-cpu#nucleo menciona pieza:lam-memoria#controlador',
    ]);
  });
});

describe('aportaDiseccion', () => {
  test('crea la disección y sus piezas, con las mismas reglas que una lámina', () => {
    const { elementos, conexiones } = aportaDiseccion(
      diseccion({ piezas: [pieza('especificador', { termino: 'duracion-de-almacenamiento' })] }),
    );
    expect(elementos).toEqual(['diseccion:dis-static', 'pieza:dis-static#especificador']);
    expect(ordenadas(conexiones)).toEqual([
      'diseccion:dis-static cita recurso:r-c23',
      'diseccion:dis-static contiene pieza:dis-static#especificador',
      'pieza:dis-static#especificador muestra termino:duracion-de-almacenamiento',
    ]);
  });

  test('los corchetes del texto que desmonta no enlazan, y los de sus explicaciones sí', () => {
    const { conexiones } = aportaDiseccion(
      diseccion({
        texto: '[[nodiscard]] int leer();',
        piezas: [pieza('atributo', { porQue: 'Es un [[termino-que-no-existe]].' }), pieza('funcion')],
        recorridos: [
          {
            id: 'leer',
            titulo: 'Entera',
            pasos: [
              { pieza: 'atributo', texto: 'Pide un [[aviso]].' },
              { pieza: 'funcion', texto: 'Se llama leer.' },
            ],
          },
        ],
      }),
    );
    expect(ordenadas(conexiones)).toEqual([
      'diseccion:dis-static cita recurso:r-c23',
      'diseccion:dis-static contiene pieza:dis-static#atributo',
      'diseccion:dis-static contiene pieza:dis-static#funcion',
      'diseccion:dis-static menciona termino:aviso',
      'diseccion:dis-static menciona termino:termino-que-no-existe',
    ]);
  });
});

describe('aportaEcuacion', () => {
  test('crea su elemento, cita su fuente y menciona los términos de su texto', () => {
    const { elementos, conexiones } = aportaEcuacion(ecuacion({ limites: 'Supone [[carga-fija]].' }));
    expect(elementos).toEqual(['ecuacion:ec-amdahl']);
    expect(ordenadas(conexiones)).toEqual([
      'ecuacion:ec-amdahl cita recurso:r-amdahl',
      'ecuacion:ec-amdahl menciona termino:carga-fija',
    ]);
  });
});

describe('aportaSecuencia', () => {
  test('menciona el término de cada participante que lo tiene y cita sus fuentes', () => {
    const { elementos, conexiones } = aportaSecuencia(
      secuencia({
        participantes: [
          { id: 'a', nombre: 'Hilo', queEs: 'Lo que avanza.', termino: 'hilo' },
          { id: 'b', nombre: 'Núcleo', queEs: 'Ejecuta un [[proceso]].' },
        ],
        citas: [{ recurso: 'r-sec', lugar: '§4' }],
      }),
    );
    expect(elementos).toEqual(['secuencia:sec-llamada']);
    expect(ordenadas(conexiones)).toEqual([
      'secuencia:sec-llamada cita recurso:r-sec',
      'secuencia:sec-llamada menciona termino:hilo',
      'secuencia:sec-llamada menciona termino:proceso',
    ]);
  });
});

describe('aportaFicha', () => {
  test('una mesa habla por su laboratorio, que es lo que nombran el plan y los capítulos', () => {
    const { elementos, conexiones } = aportaFicha(ficha({ resumen: 'Una [[cache]] pequeña.' }));
    expect(elementos).toEqual([]);
    expect(ordenadas(conexiones)).toEqual([
      'laboratorio:lab01 cita recurso:r-cache',
      'laboratorio:lab01 menciona termino:cache',
    ]);
  });

  test('lo que empieza por ins- es un instrumento', () => {
    const { elementos, conexiones } = aportaFicha(
      ficha({ id: 'ins-texto-y-tiempo', resumen: 'Un [[nombre]] en el texto.' }),
    );
    expect(elementos).toEqual(['instrumento:ins-texto-y-tiempo']);
    expect(ordenadas(conexiones)).toEqual([
      'instrumento:ins-texto-y-tiempo cita recurso:r-cache',
      'instrumento:ins-texto-y-tiempo menciona termino:nombre',
    ]);
  });
});

describe('aportaLaboratorio', () => {
  test('la portada crea el laboratorio', () => {
    const { elementos, conexiones } = aportaLaboratorio({
      id: 'lab02',
      titulo: 'La caché',
      resumen: 'Una [[cache]] pequeña.',
      mesas: ['cache'],
    });
    expect(elementos).toEqual(['laboratorio:lab02']);
    expect(ordenadas(conexiones)).toEqual(['laboratorio:lab02 menciona termino:cache']);
  });
});

describe('aportaPlan', () => {
  test('crea un capítulo por cada uno del plan, escrito o no', () => {
    const { elementos } = aportaPlan([
      volumen(1, capitulo('que-es-calcular'), capitulo('bits')),
      volumen(2, capitulo('ambito-y-vida')),
    ]);
    expect(elementos).toEqual(['capitulo:que-es-calcular', 'capitulo:bits', 'capitulo:ambito-y-vida']);
  });

  test('conecta cada capítulo con todo lo que su plan le asigna', () => {
    const { conexiones } = aportaPlan([
      volumen(
        2,
        capitulo('ambito-y-vida', {
          prerrequisitos: ['memoria'],
          dialogaCon: ['recolectar-basura'],
          hitos: ['ms-1960-algol60-bnf-blocks'],
          hiperaristas: ['he-ambito'],
          mitos: [6],
          laboratorios: ['lab03'],
          laminas: ['lam-pila'],
          instrumentos: ['ins-texto-y-tiempo'],
          rayosx: ['rx-nombre-desaparece'],
          terminos: ['ambito'],
          fuentes: ['r-c23', 'r-cpp23'],
          lecturas: ['r-libro'],
        }),
      ),
    ]);
    expect(ordenadas(conexiones)).toEqual([
      'capitulo:ambito-y-vida cita recurso:r-c23',
      'capitulo:ambito-y-vida cita recurso:r-cpp23',
      'capitulo:ambito-y-vida cita recurso:r-libro',
      'capitulo:ambito-y-vida dialoga capitulo:recolectar-basura',
      'capitulo:ambito-y-vida ejecuta instrumento:ins-texto-y-tiempo',
      'capitulo:ambito-y-vida ejecuta laboratorio:lab03',
      'capitulo:ambito-y-vida explica termino:ambito',
      'capitulo:ambito-y-vida muestra lamina:lam-pila',
      'capitulo:ambito-y-vida muestra rayosx:rx-nombre-desaparece',
      'capitulo:ambito-y-vida narra hiperarista:he-ambito',
      'capitulo:ambito-y-vida narra hito:ms-1960-algol60-bnf-blocks',
      'capitulo:ambito-y-vida refuta mito:6',
      'capitulo:ambito-y-vida requiere capitulo:memoria',
    ]);
  });
});

describe('aportaHipergrafo', () => {
  test('crea los hitos, los temas, las rutas, las carpetas y las obras', () => {
    const hipergrafo: Hipergrafo = {
      hitos: [
        {
          id: 'ms-1960-lisp',
          anio: 1960,
          aniosDeSusFuentes: { desde: 1960, hasta: 1960 },
          fechas: {},
          titulo: 'LISP',
          era: 'e',
          arco: 'a',
          carpetas: [],
          recursos: [],
          problemaPrevio: 'p',
          mecanismo: 'm',
          queResolvio: 'q',
          nuevoLimite: 'n',
        },
      ],
      aristas: [],
      hiperaristas: [
        {
          id: 'he-memoria',
          titulo: 'Memoria',
          tema: 't',
          aniosDeSusFuentes: { desde: 1950, hasta: 2020 },
          carpetas: [],
          recursos: [],
          hitos: [],
        },
      ],
      rutas: [
        {
          id: 'track-abajo',
          titulo: 'De abajo arriba',
          direccion: 'ascendente',
          nivel: 'n',
          descripcion: 'd',
          carpetas: [],
          recursos: [],
        },
      ],
      carpetas: [
        {
          id: CARPETAS[1],
          titulo: 'Fundamentos',
          pilar: 'p',
          descripcion: 'd',
          bloques: 'todos',
          prerrequisitos: [],
          continuaEn: [],
          hiperaristas: [],
          entradas: [],
        },
      ],
    };
    const { elementos, conexiones } = aportaHipergrafo(hipergrafo, ['r1', 'r2']);
    expect(elementos).toEqual([
      'hito:ms-1960-lisp',
      'hiperarista:he-memoria',
      'ruta:track-abajo',
      'carpeta:01_fundamentos_calculo_y_maquina',
      'recurso:r1',
      'recurso:r2',
    ]);
    expect(conexiones).toEqual([]);
  });
});
