import { describe, expect, it } from 'vitest';
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import { CLASES_DE_ELEMENTO, indexarConexiones } from '#dominio/conexiones/conexiones.ts';
import { planificar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Libro } from './libro.ts';
import { crearRotulador } from './rotulos.ts';

const cita = { recurso: 'ostep', lugar: 'cap. 19' };
const pieza: Pieza = {
  id: 'entrada',
  padre: null,
  nombre: 'Una entrada',
  categoria: 'ilustracion',
  queEs: 'Una traducción recordada',
  porQue: 'Para no repetirla',
};
const lamina: Lamina = {
  id: 'lam-tlb',
  titulo: 'La TLB por dentro',
  pregunta: '¿Dónde busca?',
  omite: ['las páginas grandes'],
  fuentes: [cita],
  piezas: [pieza],
  relaciones: [],
  recorridos: [],
};
const obra: Recurso = {
  id: 'ostep',
  titulo: 'Operating Systems: Three Easy Pieces',
  autores: ['Remzi Arpaci-Dusseau', 'Andrea Arpaci-Dusseau'],
  anio: 2018,
  anioOriginal: 2008,
  tipo: 'libro',
  carpeta: '03_sistema_operativo_y_memoria_virtual',
  temas: [],
  nivel: 'introductorio',
  idioma: 'en',
  url: 'https://ostep.org',
  archivo: null,
  copiaDe: null,
  acceso: 'copia-autorizada',
  licencia: 'Gratis en línea',
  familiaDeLicencia: 'Author-Authorized Free Distribution',
  porQueEsencial: '',
  resumen: '',
  prerrequisitos: [],
  relacionados: [],
  hiperaristas: [],
  hitos: [],
  rutas: [],
};
const volumen: PlanDeVolumen = {
  numero: 2,
  nombre: 'Ejecución',
  titulo: 'Ejecución',
  resumen: '',
  carpetas: [],
  capitulos: [
    planificar({
      id: 'tlb',
      titulo: 'La traducción que se recuerda',
      pregunta: '¿Por qué no tarda cuatro veces más?',
      promesa: '',
      bloques: ['B'],
      temas: [{ id: 'fallo', compromiso: 'Contar qué pasa en un fallo' }],
      prerrequisitos: [],
      terminos: ['tlb'],
      fuentes: ['ostep', 'ostep'],
    }),
  ],
};
const libro: Libro = {
  biblioteca: {
    modo: 'instantanea',
    recursos: new Map([['ostep', obra]]),
    hipergrafo: {
      hitos: [
        {
          id: 'ms-atlas',
          anio: 1962,
          aniosDeSusFuentes: { desde: 1962, hasta: 1968 },
          fechas: {},
          titulo: 'El Atlas pagina',
          era: '',
          arco: '',
          carpetas: [],
          recursos: [],
          problemaPrevio: '',
          mecanismo: '',
          queResolvio: '',
          nuevoLimite: '',
        },
      ],
      aristas: [],
      hiperaristas: [
        {
          id: 'he-memoria',
          titulo: 'La memoria por capas',
          tema: '',
          aniosDeSusFuentes: { desde: 1962, hasta: 2020 },
          carpetas: [],
          recursos: [],
          hitos: [],
        },
      ],
      rutas: [
        {
          id: 'track-memoria',
          titulo: 'De la memoria al proceso',
          direccion: 'ascendente',
          nivel: '',
          descripcion: '',
          carpetas: [],
          recursos: [],
        },
      ],
      carpetas: [
        {
          id: '03_sistema_operativo_y_memoria_virtual',
          titulo: 'Sistemas operativos',
          pilar: '',
          descripcion: '',
          bloques: ['C'],
          prerrequisitos: [],
          continuaEn: [],
          hiperaristas: [],
          entradas: [],
        },
      ],
    },
  },
  contenido: {
    plan: [volumen],
    secciones: new Map([['tlb', [{ id: 'tlb#fallo', titulo: 'Cuando no está', nivel: 2 }]]]),
    terminos: new Map([
      [
        'tlb',
        {
          id: 'tlb',
          nombre: 'memoria de traducciones',
          ingles: 'TLB',
          variantes: [],
          necesidad: '',
          definicion: '',
          frontera: '',
          falsosAmigos: [],
          lenguajes: null,
          vecinos: [],
          citas: [cita],
        },
      ],
    ]),
    mitos: new Map([
      [
        12,
        {
          id: 12,
          creencia: 'La página de memoria virtual es la línea de caché',
          porQueConvence: '',
          reto: {
            situacion: '',
            pregunta: '',
            opciones: [
              { texto: 'sí', razonamiento: '', ocurriria: { clase: 'exito' } },
              { texto: 'no', razonamiento: '', ocurriria: { clase: 'exito' } },
            ],
          },
          contraejemplo: { ejemplo: 'tlb/paginas', paso: 'ejecutar' },
          queHaPasado: '',
          verdad: '',
          dondeSeRompe: '',
          citas: [cita],
        },
      ],
    ]),
    laminas: new Map([['lam-tlb', lamina]]),
    disecciones: new Map([
      [
        'dis-pte',
        {
          id: 'dis-pte',
          titulo: 'Una entrada de tabla de páginas',
          pregunta: '',
          texto: '',
          gramatica: 'txt',
          tramos: {},
          seLee: '',
          fuentes: [cita],
          piezas: [{ ...pieza, id: 'presente', nombre: 'El bit de presencia' }],
          relaciones: [],
          recorridos: [],
        },
      ],
    ]),
    ecuaciones: new Map([
      [
        'ec-amat',
        {
          id: 'ec-amat',
          titulo: 'Tiempo medio de acceso',
          tex: 't',
          seLee: 'te',
          simbolos: [
            {
              id: 't',
              tex: 't',
              nombre: 'tiempo',
              seLee: 'te',
              queEs: '',
              unidad: 'ns',
              minimo: 0,
              maximo: 1,
              paso: 1,
              inicial: 0,
              escala: 'lineal',
            },
          ],
          resultado: { tex: 'T', nombre: 'total', seLee: 'te', unidad: 'ns', queEs: '' },
          calcular: () => 0,
          ejemplo: { valores: {}, desarrollo: [] },
          limites: '',
          cita,
        },
      ],
    ]),
    secuencias: new Map([
      [
        'sec-fallo',
        {
          id: 'sec-fallo',
          titulo: 'Un fallo de página',
          unidadDeTiempo: null,
          participantes: [
            { id: 'cpu', nombre: 'CPU', queEs: '' },
            { id: 'so', nombre: 'Núcleo', queEs: '' },
          ],
          intercambios: [],
          actividades: [],
          citas: [],
        },
      ],
    ]),
    laboratorios: new Map([
      ['lab03', { id: 'lab03', titulo: 'Memoria virtual', resumen: '', mesas: ['tlb'] }],
    ]),
    mesas: new Map([
      [
        'lab03/tlb',
        {
          id: 'lab03/tlb',
          titulo: 'La TLB',
          resumen: '',
          representa: [''],
          omite: [''],
          fuentes: [cita],
        },
      ],
      [
        'ins-reloj',
        {
          id: 'ins-reloj',
          titulo: 'El algoritmo del reloj',
          resumen: '',
          representa: [''],
          omite: [''],
          fuentes: [cita],
        },
      ],
    ]),
    incrustados: new Map([
      ['ejemplo:tlb/paginas', 'Tocar una de cada página'],
      ['medicion:tlb/latencia', 'Latencia según el tamaño'],
      ['prediccion:tlb/viajes', '¿Cuántos viajes a memoria?'],
      ['ejercicio:tlb/cuenta', 'Cuenta los fallos'],
      ['rayosx:rx-mov', 'Una lectura de memoria'],
    ]),
    conexiones: indexarConexiones([], []),
  },
};

describe('rótulos', () => {
  const rotular = crearRotulador(libro);

  it.each([
    ['capitulo:tlb', 'La traducción que se recuerda', 'Capítulo 2·1'],
    ['seccion:tlb#fallo', 'Cuando no está', '2·1 La traducción que se recuerda'],
    ['termino:tlb', 'memoria de traducciones', 'Término, en inglés TLB'],
    ['lamina:lam-tlb', 'La TLB por dentro', 'Lámina'],
    ['pieza:lam-tlb#entrada', 'Una entrada', 'Pieza de «La TLB por dentro»'],
    ['pieza:dis-pte#presente', 'El bit de presencia', 'Pieza de «Una entrada de tabla de páginas»'],
    ['diseccion:dis-pte', 'Una entrada de tabla de páginas', 'Símbolo a símbolo'],
    ['laboratorio:lab03', 'Memoria virtual', 'Laboratorio'],
    ['instrumento:ins-reloj', 'El algoritmo del reloj', 'Instrumento'],
    ['ecuacion:ec-amat', 'Tiempo medio de acceso', 'Fórmula'],
    ['secuencia:sec-fallo', 'Un fallo de página', 'Paso a paso'],
    ['mito:12', 'La página de memoria virtual es la línea de caché', 'Mito 12'],
    ['rayosx:rx-mov', 'Una lectura de memoria', 'Rayos X'],
    ['ejemplo:tlb/paginas', 'Tocar una de cada página', 'Programa de 2·1 La traducción que se recuerda'],
    ['medicion:tlb/latencia', 'Latencia según el tamaño', 'Medición de 2·1 La traducción que se recuerda'],
    [
      'prediccion:tlb/viajes',
      '¿Cuántos viajes a memoria?',
      'Predicción de 2·1 La traducción que se recuerda',
    ],
    ['ejercicio:tlb/cuenta', 'Cuenta los fallos', 'Ejercicio de 2·1 La traducción que se recuerda'],
    ['hito:ms-atlas', 'El Atlas pagina', 'Historia, 1962'],
    [
      'recurso:ostep',
      'Operating Systems: Three Easy Pieces',
      'Remzi Arpaci-Dusseau, Andrea Arpaci-Dusseau, 2018',
    ],
    ['carpeta:03_sistema_operativo_y_memoria_virtual', 'Sistemas operativos', 'Colección de la biblioteca'],
    ['hiperarista:he-memoria', 'La memoria por capas', 'Tema que atraviesa el libro'],
    ['ruta:track-memoria', 'De la memoria al proceso', 'Ruta de lectura'],
  ] as const)('%s', (elemento, titulo, contexto) => {
    expect(rotular(elemento)).toEqual({ titulo, contexto });
  });

  it('lo que no existe no tiene rótulo, sea de la clase que sea', () => {
    for (const clase of CLASES_DE_ELEMENTO) expect(rotular(`${clase}:nada`)).toBeNull();
    for (const roto of [
      'seccion:tlb#otra',
      'seccion:nada#fallo',
      'pieza:lam-tlb#otra',
      'mito:13',
      'instrumento:lab03/tlb',
      'laboratorio:ins-reloj',
    ] as const) {
      expect(rotular(roto)).toBeNull();
    }
  });

  it('lo que existe, pero es de otra clase, tampoco', () => {
    const carpeta = '03_sistema_operativo_y_memoria_virtual';
    for (const cambiado of [
      'carpeta:he-memoria',
      'carpeta:track-memoria',
      `hiperarista:${carpeta}`,
      'hiperarista:track-memoria',
      `ruta:${carpeta}`,
      'ruta:he-memoria',
      'instrumento:lab03',
      'laboratorio:ins-reloj',
    ] as const) {
      expect(rotular(cambiado), cambiado).toBeNull();
    }
  });

  it('un mito solo se llama por su número, escrito de la única forma que tiene su dirección', () => {
    for (const grafia of ['012', '0xC', '1.2e1', '12.0', ' 12', '+12']) {
      expect(rotular(`mito:${grafia}`), grafia).toBeNull();
    }
  });
});
