/**
 * De lo que anota el observador de Python o el de Java a lo que enseña el libro.
 *
 * En esos lenguajes una variable no es un trozo de memoria con su dirección: es un nombre que lleva a un objeto, y
 * el lenguaje no dice dónde está ni lo que ocupa. El observador numera los objetos según los va viendo, y aquí cada
 * uno es un bloque; cada nombre que lleva a él, una referencia. Los tamaños y los desplazamientos quedan a `null`:
 * no se saben.
 */
import type { DatoEnMemoria, InstanteDeEjecucion } from './evidencia.ts';
import { limpiarEscrito } from './limpieza.ts';
import type { MaquinaDeEjecucion } from './limpieza.ts';

/** Lo que hay detrás de un nombre: un valor que se escribe entero, o el número del objeto al que lleva. */
export interface ValorDeObjeto {
  readonly tipo: string;
  readonly texto: string;
  readonly a: number | null;
}

export interface CampoDeObjeto {
  /** Un elemento se llama por su índice o por su clave: «[3]», «['ana']». */
  readonly nombre: string;
  readonly valor: ValorDeObjeto;
}

export interface VariableDeObjetos extends CampoDeObjeto {
  /** Línea en la que recibe su primer valor. */
  readonly linea: number;
}

export interface ObjetoObservado {
  readonly numero: number;
  readonly tipo: string;
  /** Lo que se lee de él sin mirar dentro, como el texto de un `String`; vacío si no hay nada que decir. */
  readonly texto: string;
  readonly campos: readonly CampoDeObjeto[];
  readonly vivo: boolean;
}

export interface MarcoDeObjetos {
  readonly numero: number;
  readonly funcion: string;
  readonly archivo: string;
  readonly linea: number;
  readonly datos: readonly VariableDeObjetos[];
}

/** Las variables `static` de una clase de Java, o las de un módulo de Python que se ha importado. */
export interface DeTodos {
  readonly de: 'clase' | 'modulo';
  readonly nombre: string;
  readonly datos: readonly CampoDeObjeto[];
}

export interface InstanteDeObjetos {
  readonly archivo: string;
  readonly linea: number | null;
  readonly pila: readonly MarcoDeObjetos[];
  /** Las variables que no son de ninguna llamada ni de ningún objeto. */
  readonly estaticas: readonly DeTodos[];
  readonly objetos: readonly ObjetoObservado[];
  readonly devuelto: { readonly marco: number; readonly valor: ValorDeObjeto } | null;
  readonly salida: string;
}

const QUE_GUARDA: Readonly<Record<DeTodos['de'], string>> = {
  clase: 'Variables static de la clase: hay una de cada, y no una por objeto',
  modulo:
    'Variables del módulo: nacen al importarlo la primera vez y las comparten todos los que lo importan',
};

const nombreDeParte = (padre: string, nombre: string): string =>
  nombre.startsWith('[') ? `${padre}${nombre}` : `${padre}.${nombre}`;

/**
 * Cada campo con su identificador. Dos pueden llamarse igual, porque en Java una clase puede declarar un campo con
 * el nombre de uno que hereda, un mapa puede tener por claves un «1» entero y otro largo, y en Python la variable de
 * una comprensión puede ocultar a otra de la misma línea.
 */
function sinRepetir<Campo extends CampoDeObjeto>(
  campos: readonly Campo[],
  nombrar: (campo: Campo) => string,
): readonly (readonly [string, Campo])[] {
  const veces = new Map<string, number>();
  return campos.map((campo) => {
    const id = nombrar(campo);
    const cuantas = (veces.get(id) ?? 0) + 1;
    veces.set(id, cuantas);
    return [cuantas === 1 ? id : `${id}#${String(cuantas)}`, campo];
  });
}

const idDeBloque = (numero: number): string => `bloque-${String(numero)}`;

export function componerObjetos(
  instantes: readonly InstanteDeObjetos[],
  maquina: MaquinaDeEjecucion,
): readonly InstanteDeEjecucion[] {
  return instantes.map((visto): InstanteDeEjecucion => {
    const vivos = new Map(visto.objetos.filter(({ vivo }) => vivo).map((objeto) => [objeto.numero, objeto]));
    const senalar = ({ a }: ValorDeObjeto): string | null =>
      a !== null && vivos.has(a) ? idDeBloque(a) : null;
    /** De un objeto, su tipo. Si nadie se ha quedado con él ya no está, y solo se sabe el que decía la función. */
    const escribir = ({ tipo, texto, a }: ValorDeObjeto): string =>
      a === null ? texto : (vivos.get(a)?.tipo ?? tipo);
    const dato = (
      id: string,
      nombre: string,
      { tipo, texto, a }: ValorDeObjeto,
      campos: readonly CampoDeObjeto[] = [],
    ): DatoEnMemoria => ({
      id,
      nombre,
      tipo,
      desplazamiento: null,
      bytes: null,
      partes: sinRepetir(campos, (campo) => nombreDeParte(id, campo.nombre)).map(([suId, campo]) =>
        dato(suId, campo.nombre, campo.valor),
      ),
      valor: texto,
      representacion: null,
      apuntaA: senalar({ tipo, texto, a }),
      estado: 'vivo',
    });
    return {
      hilos: [
        {
          id: 'hilo-1',
          nombre: 'principal',
          archivo: visto.archivo,
          linea: visto.linea,
          pila: visto.pila.map((marco) => ({
            id: `marco-${String(marco.numero)}`,
            funcion: marco.funcion,
            ...(marco.archivo === visto.archivo ? {} : { archivo: marco.archivo }),
            linea: marco.linea,
            datos: sinRepetir(
              marco.datos,
              ({ nombre, linea }) => `marco-${String(marco.numero)}/${nombre}:${String(linea)}`,
            ).map(([id, { nombre, valor }]) => dato(id, nombre, valor)),
          })),
        },
      ],
      regiones: visto.estaticas.map(({ de, nombre: dueno, datos }) => ({
        id: `region-${dueno}`,
        nombre: dueno,
        queGuarda: QUE_GUARDA[de],
        datos: sinRepetir(datos, (campo) => `global/${dueno}.${campo.nombre}`).map(
          ([id, { nombre, valor }]) => dato(id, nombre, valor),
        ),
      })),
      dinamica: visto.objetos.map(({ numero, tipo, texto, campos, vivo }) => ({
        id: idDeBloque(numero),
        bytes: null,
        estado: vivo ? 'reservado' : 'liberado',
        contenido: vivo
          ? [dato(`${idDeBloque(numero)}/0`, `bloque ${String(numero)}`, { tipo, texto, a: null }, campos)]
          : [],
      })),
      ...(visto.devuelto === null
        ? {}
        : {
            devuelto: {
              marco: `marco-${String(visto.devuelto.marco)}`,
              valor: escribir(visto.devuelto.valor),
              apuntaA: senalar(visto.devuelto.valor),
            },
          }),
      salida: limpiarEscrito({ salida: visto.salida, errores: '' }, maquina).salida,
      comentario: null,
    };
  });
}
