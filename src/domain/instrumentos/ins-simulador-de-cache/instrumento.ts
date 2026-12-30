/**
 * El simulador que cita «El muro de memoria». El motor es el de la mesa `lab02/cache`, con sus mismas piezas y sus
 * mismas frases; aquí solo están la ficha y las escenas que pide el capítulo.
 */
import type { ConfiguracionDeCache, Nivel, NivelDeAbajo } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { conMayuscula } from '#dominio/laboratorios/lab02/comun/palabras.ts';
import { motorDeCache } from '#dominio/laboratorios/lab02/cache/motor.ts';
import type {
  AccionDeMesa,
  ConfiguracionDeMesa,
  EstadoDeMesa,
  SucesoDeMesa,
} from '#dominio/laboratorios/lab02/cache/tipos.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** Cuatro huecos de 64 bytes, y cada línea solo puede ir a uno. */
const DE_UN_HUECO: Nivel = {
  nombre: 'caché',
  bytes: 256,
  vias: 1,
  bytesPorLinea: 64,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
};

/** Solo guarda lo que echa la otra. Con sitio para una línea ya se nota. */
const RINCON: NivelDeAbajo = {
  ...DE_UN_HUECO,
  nombre: 'caché de víctimas',
  bytes: 64,
  inclusion: 'exclusiva',
};

/** Los ciclos son de ejemplo: lo justo para que la memoria quede lejos y el rincón, al lado. */
const CICLOS = { cache: 4, rincon: 5, memoria: 400 } as const;

const NUMEROS_POR_CACHE = DE_UN_HUECO.bytes / 8;

/** La mitad de delante de `a` son las masas, y la de detrás, las alturas. Se leen a la vez, `i` por `i`. */
const MASAS_Y_ALTURAS = Array.from({ length: 16 }, (_, i) => [i, NUMEROS_POR_CACHE + i]).flat();

const leyendo = (
  indices: readonly number[],
  elementos: number,
  niveles: ConfiguracionDeCache['niveles'],
): ConfiguracionDeMesa => ({
  carriles: [
    {
      nombre: 'Programa',
      cache: { niveles, semilla: 1 },
      programa: { tipo: 'leer-estos', elementos, indices },
    },
  ],
  ritmo: 'acceso',
  latencias:
    niveles.length === 1 ? [CICLOS.cache, CICLOS.memoria] : [CICLOS.cache, CICLOS.rincon, CICLOS.memoria],
  gemela: false,
});

const dosArrays = (...niveles: ConfiguracionDeCache['niveles']): ConfiguracionDeMesa =>
  leyendo(MASAS_Y_ALTURAS, 2 * NUMEROS_POR_CACHE, niveles);

/** Veinte lecturas que caben en las dos cachés. La lista que pide el ejercicio la escribe el lector. */
const VEINTE = Array.from({ length: 20 }, (_, vez) => (vez % 4) * 8);

const veinteLecturas = (vias: number): ConfiguracionDeMesa =>
  leyendo(VEINTE, 4 * NUMEROS_POR_CACHE, [{ ...DE_UN_HUECO, vias }]);

const deMemoria = ({ carriles: [carril] }: EstadoDeMesa): number =>
  carril?.cache.cuentas.lineasDeMemoria ?? 0;

/** Las frases hablan de «la caché» y «la caché de víctimas». Como nombre de una pieza, con mayúscula. */
const motor: Motor<ConfiguracionDeMesa, EstadoDeMesa, AccionDeMesa, SucesoDeMesa> = {
  ...motorDeCache,
  id: 'ins-simulador-de-cache',
  examinar: (estado, id) => {
    const pieza = motorDeCache.examinar(estado, id);
    return pieza === null ? null : { ...pieza, nombre: conMayuscula(pieza.nombre) };
  },
};

export const mesaDelSimulador: Mesa<ConfiguracionDeMesa, EstadoDeMesa, AccionDeMesa, SucesoDeMesa> = {
  ficha: {
    id: 'ins-simulador-de-cache',
    titulo: 'Una caché para probar listas de direcciones',
    resumen:
      'Un programa corto lee unas cuantas direcciones a través de una caché de cuatro líneas. Se ve en qué hueco cae cada una, a quién echa y de dónde vuelve.',
    representa: [
      'En qué conjunto cae cada dirección y qué línea sale cuando no queda sitio, con la caché que se elija.',
      'Una caché de víctimas de una línea. Guarda lo que echa la otra y, si vuelve a hacer falta, las dos se cambian el sitio.',
    ],
    omite: [
      'El tamaño de verdad. Con cuatro líneas de 64 bytes se puede seguir cada una a ojo. En una L1 como la del capítulo hay 512.',
      `Lo que se tarda en una máquina concreta. Los ${numeroEscrito(CICLOS.cache)}, ${numeroEscrito(CICLOS.rincon)} y ${numeroEscrito(CICLOS.memoria)} ciclos son de ejemplo.`,
      'Que el procesador adelante trabajo. Aquí espera cada dato antes de pedir el siguiente.',
    ],
    fuentes: [
      { recurso: 'ref-jouppi-1990-victim-cache', lugar: 'título' },
      { recurso: 'mutlu-eth-2022-lec23-caches', lugar: 'pp. 77 a 79 y 136' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'un-rincon-para-las-victimas',
      titulo: 'Con un rincón y sin él',
      invitacion:
        'La primera mitad de `a` son las masas de unas partículas, y la segunda, las alturas. En cada línea caben ocho números, porque son de 8 bytes. Cada masa cae en el mismo hueco que su altura. La segunda caché es igual, con un rincón de una sola línea al lado.',
      configuracion: dosArrays(DE_UN_HUECO),
      comparar: {
        rotulos: ['Sin rincón', 'Con un rincón de una línea'],
        configuracion: dosArrays(DE_UN_HUECO, RINCON),
      },
      horizonte: MASAS_Y_ALTURAS.length,
      fotogramas: [0, 2, 4, MASAS_Y_ALTURAS.length],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas veces hay que ir a la memoria con el rincón, si sin él se va en las 32 lecturas?',
        opciones: ['16, la mitad', '4, una por cada línea', '31, todas menos una'],
        correcta: ([, con]) => [16, 4, 31].indexOf(deMemoria(con.estado)),
        explicacion: ([sin, con]) =>
          `De ${numeroEscrito(deMemoria(sin.estado))} viajes a la memoria se pasa a ${numeroEscrito(deMemoria(con.estado))}, los de la primera vez que se pide cada línea. Las demás veces, la que hace falta está en el rincón, porque es la que se acaba de echar. Sube a su hueco, y la que estaba en él baja al rincón.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu lista de direcciones, con una vía y con dos',
      invitacion:
        'Las dos cachés miden lo mismo. En una, cada línea tiene un solo hueco, y en la otra, dos. Cambia las direcciones que se leen y mira cuál de las dos falla.',
      configuracion: veinteLecturas(1),
      comparar: { rotulos: ['Una vía', 'Dos vías'], configuracion: veinteLecturas(2) },
      horizonte: VEINTE.length,
      fotogramas: [0, 4, VEINTE.length],
    },
  ],
};

export default registrar(mesaDelSimulador);
