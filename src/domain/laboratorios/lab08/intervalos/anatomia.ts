/** Las piezas de los intervalos: los elementos, las casillas que guardan sus sumas, sus notas y los registros. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza, IdTermino } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import { cifrasDeAcceso, ultimosTocados } from '../comun/piezas.ts';
import type { Tramo as Bytes } from '../comun/piezas.ts';
import type { Anatomia } from '../comun/taller.ts';
import { cuantas } from '../comun/texto.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  BASE,
  DATO,
  NOTA,
  bytesPorCasilla,
  casillasDe,
  contenido,
  cuantosHay,
  cubre,
  despuesDe,
  direccionDe,
  elementosDe,
  notaDe,
  pendienteEncima,
  sumar,
  unoMasBajo,
} from './modelo.ts';
import type { EstadoDeIntervalos, Estrategia, Operacion, Tramo } from './modelo.ts';
import { enBinario, losElementos, piezaDeCasilla, piezaDeNota } from './relato.ts';
import type { Estado } from './tipos.ts';

/** Con más casillas que estas, solo se enseñan las últimas que ha tocado la operación, hasta tantas. */
export const CASILLAS_A_LA_VISTA = 64;
/** Con más elementos que estos, solo se enseñan los dos extremos de la operación. */
export const ELEMENTOS_A_LA_VISTA = 64;

const VALORES = new WeakMap<Estado, readonly number[]>();

/**
 * Cuánto vale cada elemento, contando ya la operación en curso. No se lee de la memoria: mientras una operación
 * cambia unas casillas y otras no, de ahí saldrían números que no son de nadie.
 */
export function valoresDe(estado: Estado): readonly number[] {
  const guardados = VALORES.get(estado);
  if (guardados !== undefined) return guardados;
  const { datos, terminadas, enCurso } = estado;
  const hechas = [...terminadas, ...(enCurso === null ? [] : [enCurso])].map(({ operacion }) => operacion);
  const valores = hechas.reduce(despuesDe, datos.forma.inicial);
  VALORES.set(estado, valores);
  return valores;
}

const VISTAS = new WeakMap<Estado, readonly number[]>();

/** Las casillas que se enseñan, en orden. */
function casillasVisibles(estado: Estado): readonly number[] {
  const guardadas = VISTAS.get(estado);
  if (guardadas !== undefined) return guardadas;
  const { datos, medida } = estado;
  const { forma } = datos;
  const todas = rango(0, casillasDe(forma));
  const tocadas = ultimosTocados(medida.traza, CASILLAS_A_LA_VISTA, (direccion) =>
    Math.floor((direccion - BASE) / bytesPorCasilla(forma)),
  );
  const visibles =
    todas.length <= CASILLAS_A_LA_VISTA + 1 ? todas : todas.filter((casilla) => tocadas.has(casilla));
  VISTAS.set(estado, visibles);
  return visibles;
}

/** La operación que se está haciendo o, si no hay ninguna, la última. */
const operacionDeAhora = ({ enCurso, terminadas }: Estado): Operacion | null =>
  enCurso?.operacion ?? terminadas.at(-1)?.operacion ?? null;

function elementosVisibles(estado: Estado): readonly number[] {
  const n = elementosDe(estado.datos.forma);
  if (n <= ELEMENTOS_A_LA_VISTA) return rango(1, n + 1);
  const operacion = operacionDeAhora(estado);
  return operacion === null ? [] : [...new Set([operacion.desde, operacion.hasta])];
}

const conNotas = ({ datos }: Estado): boolean => datos.forma.estrategia === 'notas';
const enArbol = (estrategia: Estrategia): boolean => estrategia === 'segmentos' || estrategia === 'notas';
/** Si una casilla lleva nota: las de los elementos sueltos no tienen a quién dejársela. */
const llevaNota = (estado: Estado, casilla: number): boolean =>
  conNotas(estado) && casilla > 0 && casilla < elementosDe(estado.datos.forma);

const bytesDeLaSuma = ({ forma }: EstadoDeIntervalos, casilla: number): Bytes => ({
  desde: direccionDe(forma, casilla),
  bytes: DATO,
});

// ---------------------------------------------------------------------------------------------------
// La estructura

interface Presentacion {
  readonly nombre: string;
  readonly ingles: string;
  readonly termino?: IdTermino;
  readonly explicacion: string;
}

const PRESENTACIONES: Readonly<Record<Estrategia, Presentacion>> = {
  array: {
    nombre: 'El array',
    ingles: 'array',
    explicacion: 'Guarda los elementos y nada más. Para saber lo que suman hay que leerlos.',
  },
  prefijos: {
    nombre: 'La tabla de sumas',
    ingles: 'prefix sums',
    termino: 'suma-de-prefijos',
    explicacion:
      'Cada casilla guarda lo que suman todos los elementos hasta el suyo. Lo que suma un tramo es la resta de dos casillas.',
  },
  fenwick: {
    nombre: 'El árbol de Fenwick',
    ingles: 'Fenwick tree',
    termino: 'arbol-de-fenwick',
    explicacion:
      'Es un array con una casilla por elemento, más la 0, que no se usa. Cada una guarda la suma de unos cuantos, y cuántos son lo dice el uno más bajo de su número en binario.',
  },
  segmentos: {
    nombre: 'El árbol de segmentos',
    ingles: 'segment tree',
    termino: 'arbol-de-segmentos',
    explicacion:
      'Es un array con dos casillas por elemento. La segunda mitad guarda los elementos, y la casilla k de la primera, lo que suman la 2k y la 2k + 1. No hacen falta punteros.',
  },
  notas: {
    nombre: 'El árbol de segmentos con notas',
    ingles: 'segment tree with lazy propagation',
    termino: 'propagacion-perezosa',
    explicacion:
      'Cada casilla guarda una suma y una nota. La nota dice cuánto hay que añadir todavía a cada elemento de los que tiene debajo.',
  },
};

function examinarTabla(estado: Estado): PiezaViva {
  const { forma } = estado.datos;
  const { explicacion, ...presentacion } = PRESENTACIONES[forma.estrategia];
  const seVenTodas = casillasDe(forma) <= CASILLAS_A_LA_VISTA + 1;
  return {
    id: 'tabla',
    padre: null,
    ...presentacion,
    explicacion: seVenTodas
      ? explicacion
      : `${explicacion} Son demasiadas para verlas todas: aquí están las últimas que ha tocado la operación.`,
    valor: `${cuantas(casillasDe(forma), 'casilla', 'casillas')} para ${numeroEscrito(elementosDe(forma))} elementos`,
    partes: casillasVisibles(estado).map(piezaDeCasilla),
    relaciones: [],
  };
}

const LA_CERO: Readonly<Record<Exclude<Estrategia, 'array'>, string>> = {
  prefijos:
    'Guarda lo que suman cero elementos. Así la resta vale también para un tramo que empieza en el 1.',
  fenwick: 'No se usa. A un número se le van quitando los unos hasta que queda 0, y ahí se para.',
  segmentos: 'No se usa. Con la de arriba del todo en la 1, las de debajo de la k son la 2k y la 2k + 1.',
  notas: 'No se usa. Con la de arriba del todo en la 1, las de debajo de la k son la 2k y la 2k + 1.',
};

/**
 * Si una casilla no cuadra ni contando las notas: hay un cambio a medias que no ha llegado a ella, o que solo ha
 * llegado en parte. Los elementos ya se enseñan como van a quedar.
 */
function leFaltaElCambio(estado: Estado, casilla: number, suyos: Tramo): boolean {
  const { datos } = estado;
  const suman = sumar(valoresDe(estado).slice(suyos.desde - 1, suyos.hasta));
  return contenido(datos, casilla) + pendienteEncima(datos, casilla) * cuantosHay(suyos) !== suman;
}

function explicarCasilla(estado: Estado, casilla: number): string {
  const { datos } = estado;
  const { estrategia } = datos.forma;
  const suyos = cubre(datos.forma, casilla);
  if (suyos === null) return estrategia === 'array' ? '' : LA_CERO[estrategia];
  const esUno = cuantosHay(suyos) === 1;
  const debe = pendienteEncima(datos, casilla);
  const frases = [`Guarda ${esUno ? '' : 'la suma de '}${losElementos(suyos)}.`];
  if (debe !== 0) {
    const hayQue = `${debe < 0 ? 'restar' : 'sumar'}${esUno ? 'le' : ''} todavía ${numeroEscrito(Math.abs(debe))}`;
    frases.push(
      `No está al día: por las notas de encima hay que ${hayQue}${esUno ? '' : ' a cada elemento'}.`,
    );
  }
  if (leFaltaElCambio(estado, casilla, suyos))
    frases.push('Todavía no le ha llegado todo el cambio que se está haciendo.');
  return frases.join(' ');
}

/** La otra casilla en la que cuenta lo que guarda esta, si hay alguna. */
function dondeCuenta({ forma }: EstadoDeIntervalos, casilla: number): number | null {
  if (casilla === 0) return null;
  if (enArbol(forma.estrategia)) return casilla === 1 ? null : casilla >> 1;
  const siguiente = casilla + unoMasBajo(casilla);
  return forma.estrategia === 'fenwick' && siguiente <= elementosDe(forma) ? siguiente : null;
}

function examinarCasilla(estado: Estado, casilla: number): PiezaViva {
  const { datos } = estado;
  const { estrategia } = datos.forma;
  const suyos = cubre(datos.forma, casilla);
  const sinUsar = suyos === null && estrategia !== 'prefijos';
  const hacia = dondeCuenta(datos, casilla);
  const relaciones: readonly RelacionViva[] =
    hacia === null || !casillasVisibles(estado).includes(hacia)
      ? []
      : [
          {
            tipo: 'alimenta',
            hacia: piezaDeCasilla(hacia),
            explicacion: 'Los elementos de esta cuentan también en la suma de aquella.',
          },
        ];
  const cifras: readonly Cifra[] = [
    ...(estrategia === 'fenwick' && casilla > 0
      ? [{ nombre: 'En binario', valor: enBinario(casilla), categoria: 'ilustracion' } as const]
      : []),
    ...cifrasDeAcceso(estado, bytesDeLaSuma(datos, casilla)),
  ];
  return {
    id: piezaDeCasilla(casilla),
    padre: 'tabla',
    nombre: `Casilla ${casilla}`,
    valor: sinUsar ? 'Sin usar' : numeroEscrito(contenido(datos, casilla)),
    explicacion: explicarCasilla(estado, casilla),
    cifras,
    partes: llevaNota(estado, casilla) ? [piezaDeNota(casilla)] : [],
    relaciones,
  };
}

function examinarNota(estado: Estado, casilla: number): PiezaViva {
  const { datos } = estado;
  const nota = notaDe(datos, casilla);
  return {
    id: piezaDeNota(casilla),
    padre: piezaDeCasilla(casilla),
    nombre: `Nota de la casilla ${casilla}`,
    ingles: 'lazy tag',
    termino: 'propagacion-perezosa',
    valor:
      nota === 0 ? 'Nada pendiente' : `${nota < 0 ? 'Restar' : 'Sumar'} ${numeroEscrito(Math.abs(nota))}`,
    explicacion:
      nota === 0
        ? 'Esta casilla no les debe nada a las dos de debajo.'
        : `La suma de esta casilla ya lo cuenta. Las de debajo aún no, y se enterarán cuando alguien tenga que bajar a ellas.`,
    cifras: cifrasDeAcceso(estado, { desde: direccionDe(datos.forma, casilla) + NOTA, bytes: DATO }),
    partes: [],
    relaciones: [2 * casilla, 2 * casilla + 1]
      .filter((debajo) => nota !== 0 && casillasVisibles(estado).includes(debajo))
      .map((debajo) => ({
        tipo: 'espera',
        hacia: piezaDeCasilla(debajo),
        explicacion: 'La nota se queda aquí hasta que alguien baje a esta casilla o a su compañera.',
      })),
  };
}

// ---------------------------------------------------------------------------------------------------
// Los elementos y los registros

function dondeEstaElElemento(estado: Estado, elemento: number): string {
  const { datos } = estado;
  const { forma } = datos;
  const suelto = { desde: elemento, hasta: elemento };
  /** Dónde está guardado, en una casilla para él solo. */
  const enLaSuya = (casilla: number): string =>
    `Está en la casilla ${casilla}${leFaltaElCambio(estado, casilla, suelto) ? ', que todavía no ha cambiado' : ''}.`;
  switch (forma.estrategia) {
    case 'array':
      return enLaSuya(elemento - 1);
    case 'prefijos': {
      const va = contenido(datos, elemento) - contenido(datos, elemento - 1);
      const aMedias = va !== valoresDe(estado)[elemento - 1];
      return `No está guardado. Es lo que va de la casilla ${elemento - 1} a la ${elemento}.${aMedias ? ' A medio cambio, la resta aún no da lo que vale.' : ''}`;
    }
    case 'fenwick':
      return elemento % 2 === 1
        ? enLaSuya(elemento)
        : `No está guardado suelto. En la casilla ${elemento} está sumado con ${unoMasBajo(elemento) === 2 ? 'el de antes' : `los ${unoMasBajo(elemento) - 1} de antes`}.`;
    case 'segmentos':
    case 'notas': {
      const casilla = elementosDe(forma) + elemento - 1;
      if (pendienteEncima(datos, casilla) === 0) return enLaSuya(casilla);
      const pone = `En la casilla ${casilla} pone ${numeroEscrito(contenido(datos, casilla))}.`;
      return leFaltaElCambio(estado, casilla, suelto)
        ? `${pone} Una parte de lo que falta está apuntada en las notas de encima, y el cambio de ahora no ha llegado todavía.`
        : `${pone} Lo que falta está apuntado en las notas de encima.`;
    }
  }
}

function examinarElementos(estado: Estado): PiezaViva {
  const valores = valoresDe(estado);
  return {
    id: 'valores',
    padre: null,
    nombre: 'Los elementos',
    valor: `${numeroEscrito(valores.length)}, y suman ${numeroEscrito(sumar(valores))}`,
    explicacion: 'Lo que vale cada uno, lo guarde la estructura suelto o no. Se cuentan desde el 1.',
    partes: elementosVisibles(estado).map((elemento) => `valores/${elemento}`),
    relaciones: [],
  };
}

function examinarElemento(estado: Estado, elemento: number): PiezaViva {
  return {
    id: `valores/${elemento}`,
    padre: 'valores',
    nombre: `Elemento ${elemento}`,
    valor: numeroEscrito(valoresDe(estado)[elemento - 1] ?? 0),
    explicacion: dondeEstaElElemento(estado, elemento),
    partes: [],
    relaciones: [],
  };
}

function examinarSuma({ datos }: Estado): PiezaViva {
  const { lleva } = datos.cabecera;
  return {
    id: 'suma',
    padre: null,
    nombre: 'Lo que lleva sumado',
    valor: lleva === null ? 'Nada' : numeroEscrito(lleva),
    explicacion:
      lleva === null
        ? 'Solo se usa al preguntar.'
        : 'El programa lo tiene en un registro del procesador: sumarle algo no toca la memoria.',
    partes: [],
    relaciones: [],
  };
}

function examinarIndice({ datos }: Estado): PiezaViva {
  const { forma, cabecera } = datos;
  const [una, otra = una] = cabecera.va;
  const enFenwick = forma.estrategia === 'fenwick';
  const valor =
    una === undefined || otra === undefined
      ? 'En ninguna casilla'
      : una === otra
        ? `Casilla ${una}${enFenwick ? `, ${enBinario(una)} en binario` : ''}`
        : `De la casilla ${una} a la ${otra}`;
  return {
    id: 'indice',
    padre: null,
    nombre: 'Por dónde va',
    valor,
    explicacion: enFenwick
      ? 'Para sumar se le quita el uno más bajo. Para cambiar un elemento se le suma.'
      : 'Subir un piso es partir por dos, y no hace falta leer ningún puntero.',
    partes: [],
    relaciones: [],
  };
}

const conIndice = ({ datos: { forma } }: Estado): boolean =>
  forma.estrategia === 'fenwick' || forma.estrategia === 'segmentos';

const PATRON_DE_CASILLA = /^casillas\/(0|[1-9]\d*)(\/nota)?$/u;
const PATRON_DE_ELEMENTO = /^valores\/([1-9]\d*)$/u;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'tabla') return examinarTabla(estado);
  if (id === 'valores') return examinarElementos(estado);
  if (id === 'suma') return examinarSuma(estado);
  if (id === 'indice') return conIndice(estado) ? examinarIndice(estado) : null;
  const elemento = Number(PATRON_DE_ELEMENTO.exec(id)?.[1] ?? Number.NaN);
  if (elementosVisibles(estado).includes(elemento)) return examinarElemento(estado, elemento);
  const [, numero = '', nota] = PATRON_DE_CASILLA.exec(id) ?? [];
  const casilla = numero === '' ? -1 : Number(numero);
  if (!casillasVisibles(estado).includes(casilla)) return null;
  if (nota === undefined) return examinarCasilla(estado, casilla);
  return llevaNota(estado, casilla) ? examinarNota(estado, casilla) : null;
}

export const anatomia: Anatomia<EstadoDeIntervalos, Operacion, Paso, Resultado> = {
  // Aquí nada se compara ni se sigue: lo que distingue a unas de otras es cuánto leen y cuánto escriben.
  contadores: ['lecturas', 'escrituras', 'lineas', 'fallos'],
  ocupa: ({ forma }) => [{ desde: BASE, bytes: casillasDe(forma) * bytesPorCasilla(forma) }],
  quienVive: (estado, { desde, bytes }) => {
    const { forma } = estado.datos;
    return casillasVisibles(estado)
      .filter((casilla) => {
        const suya = direccionDe(forma, casilla);
        return suya < desde + bytes && desde < suya + bytesPorCasilla(forma);
      })
      .map(piezaDeCasilla);
  },
  piezas: (estado) => ['valores', 'tabla', 'suma', ...(conIndice(estado) ? ['indice'] : [])],
  examinar,
};
