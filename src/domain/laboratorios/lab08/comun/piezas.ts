/**
 * Las piezas que tienen todas las mesas: la operación, sus cuentas, la caché y la memoria con sus líneas
 * de 64 bytes. La estructura que se estudia la dibuja cada mesa; aquí está lo que hay debajo de ella.
 */
import type { IdPieza, IdTermino } from '#dominio/compartido/identificadores.ts';
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Matiz } from '#dominio/anatomia/relacion.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { conjuntosDe, lineasDe, ubicar } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { ClaseDeFallo, Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { configuracionDeCache, cuentasDeAhora, lineasEnCache } from './marcha.ts';
import type { Marcha } from './marcha.ts';
import { CUENTAS_A_CERO, lineasTocadas, sumarCuentas } from './memoria.ts';
import type { Acceso, Cuentas } from './memoria.ts';
import { rango } from './numeros.ts';
import { cuantas, decimal, enumerar, hex, tamano } from './texto.ts';

/** Unos bytes seguidos: dónde empiezan y cuántos son. */
export interface Tramo {
  readonly desde: number;
  readonly bytes: number;
}

/** Lo que cada mesa dice de su estructura para poder dibujar la memoria. */
export interface Suelo<Datos, Operacion, Paso, Resultado> {
  /** Los tramos de memoria que ocupa la estructura ahora. */
  readonly ocupa: (datos: Datos) => readonly Tramo[];
  /** Las piezas de la estructura que tienen algún byte en un tramo, y que existen ahora. */
  readonly quienVive: (marcha: Marcha<Datos, Operacion, Paso, Resultado>, tramo: Tramo) => readonly IdPieza[];
  /** Las cuentas que se enseñan, en orden. Si no se dice nada, las de una estructura en la que se busca. */
  readonly contadores?: readonly IdContador[];
}

/** Cómo se llama en este laboratorio que una línea contenga los bytes de una pieza. */
export const GUARDA: Matiz = {
  id: 'guarda',
  verbo: 'posee',
  directa: 'guarda bytes de',
  inversa: 'tiene bytes en',
  queSignifica: 'Los bytes de la pieza, todos o una parte, caen dentro de esa línea de memoria.',
};

/** Con más líneas que estas solo se enseñan las que ha pisado algún acceso. */
export const LINEAS_A_LA_VISTA = 64;

const PATRON_DE_LINEA = /^memoria\/linea-([0-9a-f]+)$/u;

export const piezaDeLinea = (direccion: number): IdPieza => `memoria/linea-${direccion.toString(16)}`;

const BYTES_POR_BLOQUE = 64;
const bloquesDe = (desde: number, bytes: number): readonly number[] =>
  rango(Math.floor(desde / BYTES_POR_BLOQUE), Math.floor((desde + bytes - 1) / BYTES_POR_BLOQUE) + 1);

/**
 * Por cada bloque de 64 bytes, el orden de los accesos que lo tocan. Se hace una vez por traza: al examinar un
 * estado se pregunta por los accesos de cada pieza, y recorrer mil claves deja una traza de miles.
 */
const INDICES = new WeakMap<readonly Acceso[], ReadonlyMap<number, readonly number[]>>();

function indiceDe(traza: readonly Acceso[]): ReadonlyMap<number, readonly number[]> {
  const guardado = INDICES.get(traza);
  if (guardado !== undefined) return guardado;
  const indice = new Map<number, number[]>();
  traza.forEach(({ direccion, bytes }, orden) => {
    for (const bloque of bloquesDe(direccion, bytes)) {
      const suyos = indice.get(bloque);
      if (suyos === undefined) indice.set(bloque, [orden]);
      else suyos.push(orden);
    }
  });
  INDICES.set(traza, indice);
  return indice;
}

/** Accesos que tocan alguno de los bytes de un tramo, en el orden en que ocurrieron. */
export function accesosEn(traza: readonly Acceso[], { desde, bytes }: Tramo): readonly Acceso[] {
  const indice = indiceDe(traza);
  const ordenes = new Set(bloquesDe(desde, bytes).flatMap((bloque) => indice.get(bloque) ?? []));
  return [...ordenes]
    .sort((uno, otro) => uno - otro)
    .flatMap((orden) => traza[orden] ?? [])
    .filter(({ direccion, bytes: suyos }) => direccion < desde + bytes && desde < direccion + suyos);
}

/** Qué le ha hecho a un tramo la operación de ahora. Vacío si no lo ha tocado. */
export function cifrasDeAcceso<Datos, Operacion, Paso, Resultado>(
  { medida: { traza }, terminadas, enCurso }: Marcha<Datos, Operacion, Paso, Resultado>,
  tramo: Tramo,
): readonly Cifra[] {
  const suyos = accesosEn(traza, tramo);
  const ultimo = suyos.at(-1);
  if (ultimo === undefined) return [];
  const escrituras = suyos.filter(({ tipo }) => tipo === 'escritura').length;
  const partes = [
    ...(suyos.length > escrituras ? [cuantas(suyos.length - escrituras, 'lectura', 'lecturas')] : []),
    ...(escrituras > 0 ? [cuantas(escrituras, 'escritura', 'escrituras')] : []),
  ];
  const operacion = terminadas.length + (enCurso === null ? 0 : 1);
  return [
    { nombre: 'En esta operación', valor: enumerar(partes), categoria: 'ilustracion' },
    {
      nombre: 'Último acceso',
      valor: `el ${numeroEscrito(traza.lastIndexOf(ultimo) + 1)}.º de la operación ${numeroEscrito(operacion)}`,
      categoria: 'ilustracion',
    },
  ];
}

/**
 * Los últimos sitios distintos que ha tocado una operación, como mucho `cuantos`. `sitioDe` dice en cuál cae
 * una dirección. Una operación que lo recorre todo toca miles, y nadie puede mirarlos a la vez.
 */
export function ultimosTocados(
  traza: readonly Acceso[],
  cuantos: number,
  sitioDe: (direccion: number) => number | null,
): ReadonlySet<number> {
  const sitios = new Set<number>();
  for (let orden = traza.length - 1; orden >= 0 && sitios.size < cuantos; orden -= 1) {
    const acceso = traza[orden];
    const sitio = acceso === undefined ? null : sitioDe(acceso.direccion);
    if (sitio !== null) sitios.add(sitio);
  }
  return sitios;
}

/** Direcciones de las líneas en las que cae algún byte de los tramos, de menor a mayor. */
export function lineasDeTramos(tramos: readonly Tramo[], bytesPorLinea: number): readonly number[] {
  const lineas = new Set<number>();
  for (const { desde, bytes } of tramos) {
    const primera = desde - (desde % bytesPorLinea);
    for (let linea = primera; linea < desde + bytes; linea += bytesPorLinea) lineas.add(linea);
  }
  return [...lineas].sort((una, otra) => una - otra);
}

/** Las de cada estado se calculan una vez: al examinarlo se pregunta por ellas en cada línea. */
const LINEAS_VISIBLES = new WeakMap<object, readonly number[]>();

/** Las líneas que se enseñan: todas las que ocupa la estructura o, si son muchas, las ya pisadas. */
function lineasVisibles<Datos, Operacion, Paso, Resultado>(
  suelo: Suelo<Datos, Operacion, Paso, Resultado>,
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
): readonly number[] {
  const guardadas = LINEAS_VISIBLES.get(marcha);
  if (guardadas !== undefined) return guardadas;
  const { datos, geometria, cache, medida } = marcha;
  const { bytesPorLinea } = geometria;
  const ocupadas = lineasDeTramos(suelo.ocupa(datos), bytesPorLinea);
  const pisadas = [
    ...cache.niveles[0].vistas.map((linea) => linea * bytesPorLinea),
    ...lineasTocadas(medida.traza, bytesPorLinea).map((linea) => linea * bytesPorLinea),
  ];
  const todas = ocupadas.length <= LINEAS_A_LA_VISTA ? [...ocupadas, ...pisadas] : pisadas;
  const visibles = [...new Set(todas)].sort((una, otra) => una - otra);
  LINEAS_VISIBLES.set(marcha, visibles);
  return visibles;
}

const NOMBRE_DE_CLASE: Readonly<Record<Exclude<ClaseDeFallo, 'inclusion'>, string>> = {
  'primera-vez': 'Fallos de primera vez',
  capacidad: 'Fallos de capacidad',
  conflicto: 'Fallos de conflicto',
};

const esLaDeZen4 = ({ bytes, vias, bytesPorLinea }: Geometria): boolean =>
  bytes === 32 * 1024 && vias === 8 && bytesPorLinea === 64;

function examinarCache<Datos, Operacion, Paso, Resultado>({
  cache,
  geometria,
}: Marcha<Datos, Operacion, Paso, Resultado>): PiezaViva {
  const { cuentas } = cache.niveles[0];
  const conjuntos = conjuntosDe(geometria);
  const forma = `${tamano(geometria.bytes)} en ${cuantas(conjuntos, 'conjunto', 'conjuntos')} de ${cuantas(geometria.vias, 'vía', 'vías')}`;
  return {
    id: 'cache',
    padre: null,
    nombre: 'La caché',
    ingles: 'cache',
    valor: `${cuantas(lineasEnCache(cache), 'línea', 'líneas')} de ${numeroEscrito(lineasDe(geometria))}`,
    explicacion:
      `Guarda copias de las últimas líneas que se han usado: ${forma}` +
      `${esLaDeZen4(geometria) ? ', como la L1 de datos de un núcleo Zen 4' : ''}. ` +
      'Un acceso a una línea que está aquí no sale del núcleo.',
    termino: 'cache',
    cifras: [
      { nombre: 'Aciertos', valor: numeroEscrito(cuentas.aciertos), categoria: 'ilustracion' },
      ...(['primera-vez', 'capacidad', 'conflicto'] as const).map((clase): Cifra => ({
        nombre: NOMBRE_DE_CLASE[clase],
        valor: numeroEscrito(cuentas.porClase[clase]),
        categoria: 'ilustracion',
      })),
    ],
    partes: [],
    relaciones: [],
  };
}

function examinarLinea<Datos, Operacion, Paso, Resultado>(
  suelo: Suelo<Datos, Operacion, Paso, Resultado>,
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
  direccion: number,
): PiezaViva {
  const { geometria, medida, cache } = marcha;
  const { bytesPorLinea } = geometria;
  const tramo = { desde: direccion, bytes: bytesPorLinea };
  const dentro = ubicar(configuracionDeCache(geometria), cache, 0, direccion / bytesPorLinea) !== null;
  const accesos = accesosEn(medida.traza, tramo);
  const usados = new Set(
    accesos.flatMap(({ direccion: desde, bytes }) =>
      Array.from({ length: bytes }, (_, byte) => desde + byte).filter(
        (byte) => byte >= direccion && byte < direccion + bytesPorLinea,
      ),
    ),
  ).size;
  const relaciones: RelacionViva[] = suelo.quienVive(marcha, tramo).map((hacia) => ({
    tipo: 'posee',
    matiz: GUARDA.id,
    hacia,
    explicacion: 'Al traer la línea vienen también estos bytes, se vayan a usar o no.',
  }));
  if (dentro)
    relaciones.push({
      tipo: 'alimenta',
      hacia: 'cache',
      explicacion: 'La caché tiene ahora una copia entera.',
    });
  return {
    id: piezaDeLinea(direccion),
    padre: 'memoria',
    nombre: `Línea ${hex(direccion)}`,
    ingles: 'cache line',
    valor: `${dentro ? 'En la caché' : 'Solo en la memoria'}, ${cuantas(accesos.length, 'acceso', 'accesos')}`,
    explicacion: `Son los ${bytesPorLinea} bytes que van de ${hex(direccion)} a ${hex(direccion + bytesPorLinea - 1)}. ${
      dentro
        ? 'La caché los tiene todos desde que alguien pidió uno de ellos.'
        : 'Leer cualquiera de ellos obliga a traerlos todos.'
    }`,
    termino: 'linea-de-cache',
    cifras: [
      {
        nombre: 'Bytes usados en esta operación',
        valor: `${usados} de ${bytesPorLinea}`,
        categoria: 'ilustracion',
      },
      ...cifrasDeAcceso(marcha, tramo),
    ],
    partes: [],
    relaciones,
  };
}

function examinarMemoria<Datos, Operacion, Paso, Resultado>(
  suelo: Suelo<Datos, Operacion, Paso, Resultado>,
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
): PiezaViva {
  const { bytesPorLinea } = marcha.geometria;
  const ocupadas = lineasDeTramos(suelo.ocupa(marcha.datos), bytesPorLinea).length;
  const { lineas } = cuentasDeAhora(marcha);
  const visibles = lineasVisibles(suelo, marcha);
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria',
    ingles: 'memory',
    valor: `${cuantas(lineas, 'línea tocada', 'líneas tocadas')} de ${numeroEscrito(ocupadas)}`,
    explicacion:
      `La estructura ocupa ${cuantas(ocupadas, 'línea', 'líneas')} de ${bytesPorLinea} bytes. ` +
      'El procesador no trae bytes sueltos: cada vez que le falta uno trae la línea entera en la que está.',
    partes: visibles.map(piezaDeLinea),
    relaciones: [
      { tipo: 'alimenta', hacia: 'cache', explicacion: 'De aquí salen las líneas que la caché no tiene.' },
    ],
  };
}

interface Contador {
  readonly nombre: string;
  /** Cómo se cuenta una y cómo se cuentan varias. */
  readonly unidad: readonly [string, string];
  readonly valor: (cuentas: Cuentas) => number;
  readonly explicacion: string;
  readonly termino?: IdTermino;
}

export const CONTADORES = {
  comparaciones: {
    nombre: 'Comparaciones',
    unidad: ['comparación', 'comparaciones'],
    valor: ({ comparaciones }) => comparaciones,
    explicacion: 'Las que deciden por dónde sigue la operación. Es lo que cuenta la O grande.',
  },
  lecturas: {
    nombre: 'Lecturas',
    unidad: ['lectura', 'lecturas'],
    valor: ({ lecturas }) => lecturas,
    explicacion: 'Veces que ha leído un dato de la memoria. Leer dos veces el mismo cuenta dos.',
  },
  escrituras: {
    nombre: 'Escrituras',
    unidad: ['escritura', 'escrituras'],
    valor: ({ escrituras }) => escrituras,
    explicacion: 'Veces que ha guardado un dato en la memoria.',
  },
  saltos: {
    nombre: 'Saltos de puntero',
    unidad: ['salto de puntero', 'saltos de puntero'],
    termino: 'persecucion-de-punteros',
    valor: ({ saltos }) => saltos,
    explicacion:
      'Accesos cuya dirección estaba guardada en la propia estructura. El procesador no puede pedirlos hasta que llega el dato anterior.',
  },
  lineas: {
    nombre: 'Líneas tocadas',
    unidad: ['línea', 'líneas'],
    termino: 'linea-de-cache',
    valor: ({ lineas }) => lineas,
    explicacion: 'Líneas distintas en las que ha leído o escrito algo.',
  },
  fallos: {
    nombre: 'Fallos de caché',
    unidad: ['fallo', 'fallos'],
    termino: 'fallo-de-cache',
    valor: ({ fallos }) => fallos,
    explicacion: 'Accesos que no encontraron su línea en la caché y tuvieron que esperar a la memoria.',
  },
} as const satisfies Readonly<Record<string, Contador>>;

export type IdContador = keyof typeof CONTADORES;
export const CONTADORES_DE_BUSCAR = [
  'comparaciones',
  'saltos',
  'lineas',
  'fallos',
] as const satisfies readonly IdContador[];

/** Lo que ha costado algo, sin los fallos: «3 comparaciones, 0 saltos de puntero y 1 línea». */
export function contarElCoste(cuentas: Cuentas, contadores: readonly IdContador[]): string {
  return enumerar(
    contadores.flatMap((id) => {
      const {
        valor,
        unidad: [una, varias],
      } = CONTADORES[id];
      const cuantos = valor(cuentas);
      // Una pregunta no escribe nada, y decir cada vez que ha escrito cero estorba.
      if (id === 'fallos' || (id === 'escrituras' && cuantos === 0)) return [];
      return [cuantas(cuantos, una, varias)];
    }),
  );
}

function sumarTodas(terminadas: readonly { readonly cuentas: Cuentas }[]): Cuentas {
  return terminadas.reduce((suma, { cuentas }) => sumarCuentas(suma, cuentas), CUENTAS_A_CERO);
}

function examinarContador<Datos, Operacion, Paso, Resultado>(
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
  id: IdContador,
): PiezaViva {
  const { nombre, valor, explicacion, termino }: Contador = CONTADORES[id];
  const { terminadas } = marcha;
  const total = valor(sumarTodas(terminadas));
  return {
    id: `cuentas/${id}`,
    padre: 'cuentas',
    nombre,
    valor: numeroEscrito(valor(cuentasDeAhora(marcha))),
    explicacion,
    ...(termino === undefined ? {} : { termino }),
    cifras:
      terminadas.length === 0
        ? []
        : [
            {
              nombre: 'En las operaciones terminadas',
              valor: numeroEscrito(total),
              categoria: 'ilustracion',
            },
            {
              nombre: 'De media en cada una',
              valor: decimal(total / terminadas.length),
              categoria: 'ilustracion',
            },
          ],
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: 'operacion', explicacion: 'Se pone a cero al empezar cada operación.' },
    ],
  };
}

function examinarCuentas<Datos, Operacion, Paso, Resultado>(
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
  contadores: readonly IdContador[],
): PiezaViva {
  const { lecturas, escrituras, bytesUtiles, bytesTraidos } = cuentasDeAhora(marcha);
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Lo que cuesta',
    valor: `${cuantas(lecturas, 'lectura', 'lecturas')} y ${cuantas(escrituras, 'escritura', 'escrituras')}`,
    explicacion:
      bytesTraidos === 0
        ? 'La operación aún no ha tocado la memoria.'
        : `La operación usa ${cuantas(bytesUtiles, 'byte', 'bytes')} de los ${numeroEscrito(bytesTraidos)} que hay en las líneas que toca.`,
    partes: contadores.map((id) => `cuentas/${id}`),
    relaciones: [],
  };
}

/** Las piezas comunes que existen siempre, en el orden en que se leen. */
export const PIEZAS_COMUNES: readonly IdPieza[] = ['cuentas', 'memoria', 'cache'];

/** Una de las piezas comunes, salvo la operación; `null` si `id` no es ninguna de ellas. */
export function examinarComun<Datos, Operacion, Paso, Resultado>(
  suelo: Suelo<Datos, Operacion, Paso, Resultado>,
  marcha: Marcha<Datos, Operacion, Paso, Resultado>,
  id: IdPieza,
): PiezaViva | null {
  const { contadores = CONTADORES_DE_BUSCAR } = suelo;
  if (id === 'cuentas') return examinarCuentas(marcha, contadores);
  if (id === 'cache') return examinarCache(marcha);
  if (id === 'memoria') return examinarMemoria(suelo, marcha);
  const contador = contadores.find((uno) => id === `cuentas/${uno}`);
  if (contador !== undefined) return examinarContador(marcha, contador);
  const direccion = PATRON_DE_LINEA.exec(id)?.[1];
  if (direccion === undefined) return null;
  const linea = Number.parseInt(direccion, 16);
  return lineasVisibles(suelo, marcha).includes(linea) && piezaDeLinea(linea) === id
    ? examinarLinea(suelo, marcha, linea)
    : null;
}
