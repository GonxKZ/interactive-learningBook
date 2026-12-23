/**
 * Dónde cae cada cosa en el dibujo de la caché. Todo sale del estado del motor: aquí solo se decide en qué
 * fila y en qué casilla va, y qué hay que señalar en este paso.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { copiaDe, datosPorLinea } from '#dominio/laboratorios/lab02/cache/datos.ts';
import type { Viaje } from '#dominio/laboratorios/lab02/cache/datos.ts';
import { prepararPrograma } from '#dominio/laboratorios/lab02/cache/programas.ts';
import type { ProgramaPreparado } from '#dominio/laboratorios/lab02/cache/programas.ts';
import { NOMBRE_DE_MARCA, cifrasDe } from '#dominio/laboratorios/lab02/cache/textos.ts';
import type {
  CarrilConfigurado,
  EstadoDeCarril,
  EstadoDeMesa,
  Peticion,
  SucesoDeMesa,
} from '#dominio/laboratorios/lab02/cache/tipos.ts';
import {
  bitsDe,
  conjuntosDe,
  lineasDe,
  partirDireccion,
  proximaVia,
  ubicar,
} from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { contar, enBinario, hexadecimal } from '#dominio/laboratorios/lab02/comun/palabras.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** Los mismos topes que las piezas: con más datos, las líneas no se abren; con más conjuntos, no salen todos. */
const DATOS_QUE_SE_ABREN = 64;
const CONJUNTOS_QUE_SE_ENSENAN = 16;
const CASILLAS_POR_RENGLON = 8;

const rango = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

const sinRepetir = (numeros: Iterable<number>): readonly number[] =>
  [...new Set(numeros)].sort((a, b) => a - b);

/** Un programa con su caché, tal como está ahora. */
export interface Calle {
  /** Lo que llevan delante los nombres de sus piezas: «carril-1/», o nada si es el único. */
  readonly prefijo: string;
  readonly configurado: CarrilConfigurado;
  readonly carril: EstadoDeCarril;
  /** El mismo carril un paso antes. `null` en el paso 0. */
  readonly antes: EstadoDeCarril | null;
  readonly preparado: ProgramaPreparado;
  /** Si los datos de una línea se tocan uno a uno. */
  readonly seAbren: boolean;
  /** Una calle estrecha, porque hay varias a la vez. */
  readonly estrecha: boolean;
}

export function callesDe(
  { configuracion, carriles }: EstadoDeMesa,
  anterior: EstadoDeMesa | null,
): readonly Calle[] {
  const varias = configuracion.carriles.length > 1;
  const datos = configuracion.carriles.reduce(
    (total, { programa }) => total + prepararPrograma(programa).celdas.length,
    0,
  );
  return configuracion.carriles.flatMap((configurado, indice) => {
    const carril = carriles[indice];
    if (carril === undefined) return [];
    return [
      {
        prefijo: varias ? `carril-${indice + 1}/` : '',
        configurado,
        carril,
        antes: anterior?.carriles[indice] ?? null,
        preparado: prepararPrograma(configurado.programa),
        seAbren: datos <= DATOS_QUE_SE_ABREN,
        estrecha: varias,
      },
    ];
  });
}

/** Cada fila del dibujo pregunta lo mismo de su calle: se calcula la primera vez y se recuerda. */
function unaVez<Resultado>(calcular: (calle: Calle) => Resultado): (calle: Calle) => Resultado {
  const conocidos = new WeakMap<Calle, { readonly resultado: Resultado }>();
  return (calle) => {
    const conocido = conocidos.get(calle) ?? { resultado: calcular(calle) };
    conocidos.set(calle, conocido);
    return conocido.resultado;
  };
}

const primerNivel = ({ configurado }: Calle) => configurado.cache.niveles[0];

const reparto = (calle: Calle): ReadonlyMap<number, readonly number[]> =>
  datosPorLinea(calle.preparado, primerNivel(calle).bytesPorLinea);

/** Los datos del programa que hay en una línea, en orden de dirección. */
export const datosDe = (calle: Calle, linea: number): readonly number[] => reparto(calle).get(linea) ?? [];

// — El programa ———————————————————————————————————————————————————————————————————————————————————

/** Los renglones que se enseñan. En una calle estrecha, solo los que leen o escriben: los demás no caben. */
export function codigoALaVista(
  { estrecha, preparado: { codigo, pasos } }: Calle,
  entero: boolean,
): readonly { readonly linea: number; readonly texto: string }[] {
  const acceden = new Set(pasos.map(({ linea }) => linea));
  return codigo
    .map(({ texto }, linea) => ({ linea, texto }))
    .filter(({ linea }) => entero || !estrecha || acceden.has(linea));
}

// — La regla —————————————————————————————————————————————————————————————————————————————————————

/** Cómo se dibuja una línea en esta calle. Todas miden lo mismo, así que sus bytes caen unos debajo de otros. */
export interface Regla {
  /** Una tira con sus casillas, o una ficha pequeña si en cada línea hay un solo dato. */
  readonly forma: 'tiras' | 'fichas';
  readonly bytesPorCasilla: number;
  readonly columnas: number;
  readonly renglones: number;
}

export const reglaDe = unaVez((calle): Regla => {
  const { bytesPorLinea } = primerNivel(calle);
  const forma = [...reparto(calle).values()].every(({ length }) => length === 1) ? 'fichas' : 'tiras';
  const bytesPorCasilla = calle.preparado.celdas.reduce(
    (menor, { bytes }) => Math.min(menor, bytes),
    bytesPorLinea,
  );
  const casillas = forma === 'fichas' ? 1 : bytesPorLinea / bytesPorCasilla;
  return {
    forma,
    bytesPorCasilla,
    columnas: Math.min(CASILLAS_POR_RENGLON, casillas),
    renglones: Math.ceil(casillas / CASILLAS_POR_RENGLON),
  };
});

/** En qué byte de la línea empieza cada columna: 0, 8, 16… Con dos renglones, los del primero. */
export const principiosDe = ({ columnas, bytesPorCasilla }: Regla): readonly number[] =>
  rango(columnas).map((columna) => columna * bytesPorCasilla);

// — Lo que se pide ————————————————————————————————————————————————————————————————————————————————

export const peticionVisible = ({ carril: { enCurso, ultimo } }: Calle): Peticion | null =>
  enCurso?.peticion ?? ultimo?.peticion ?? null;

const haMovido = ({ carril, antes }: Calle): boolean => antes !== null && antes !== carril;

/** Los datos que se han pedido en este paso: uno, o los de una vuelta entera. */
export const pedidosDe = unaVez((calle): ReadonlySet<number> => {
  const { carril, antes, preparado } = calle;
  const peticion = peticionVisible(calle);
  if (antes !== null && haMovido(calle) && carril.empezados - antes.empezados > 1) {
    return new Set(preparado.pasos.slice(antes.empezados, carril.empezados).map(({ celda }) => celda));
  }
  return new Set(peticion?.celda === null || peticion === null ? [] : [peticion.celda]);
});

/** Las líneas en las que cae lo que se ha pedido en este paso. */
export const lineasPedidas = unaVez((calle): ReadonlySet<number> => {
  const { bytesPorLinea } = primerNivel(calle);
  const peticion = peticionVisible(calle);
  const pedidos = [...pedidosDe(calle)].map((celda) => calle.preparado.celdas[celda]?.direccion ?? 0);
  const direcciones = pedidos.length > 0 ? pedidos : peticion === null ? [] : [peticion.direccion];
  return new Set(direcciones.map((direccion) => Math.floor(direccion / bytesPorLinea)));
});

/**
 * Los datos que ya se han usado de cada línea desde que entró en el primer nivel. Se cuentan los accesos del programa;
 * si el lector ha metido alguno suyo, las posiciones ya no casan y no se señala nada.
 */
export const usadosDe = unaVez((calle): ReadonlyMap<number, ReadonlySet<number>> => {
  const { carril, preparado } = calle;
  const { bytesPorLinea } = primerNivel(calle);
  const usados = new Map<number, Set<number>>();
  const casan = carril.marcas.length + (carril.enCurso === null ? 0 : 1) === carril.empezados;
  for (const [lugar, marca] of casan ? carril.marcas.entries() : []) {
    const paso = preparado.pasos[lugar];
    if (paso === undefined) continue;
    const linea = Math.floor(paso.acceso.direccion / bytesPorLinea);
    const suyos = marca === 'acierto' ? (usados.get(linea) ?? new Set<number>()) : new Set<number>();
    usados.set(linea, suyos.add(paso.celda));
  }
  return usados;
});

// — La dirección ——————————————————————————————————————————————————————————————————————————————————

export type NombreDeParte = 'etiqueta' | 'conjunto' | 'desplazamiento';

export interface Parte {
  readonly parte: NombreDeParte;
  /** Lo que se lee debajo: «etiqueta 0», «byte 24». */
  readonly rotulo: string;
  readonly numero: number;
  readonly bits: string;
}

export interface DireccionDibujada {
  readonly enHexadecimal: string;
  readonly partes: readonly Parte[];
}

export function direccionDe(calle: Calle, peticion: Peticion): DireccionDibujada {
  const nivel = primerNivel(calle);
  const { indice, desplazamiento: bitsDelByte } = bitsDe(nivel);
  const { etiqueta, conjunto, desplazamiento } = partirDireccion(nivel, peticion.direccion);
  const cifras = cifrasDe(calle.configurado);
  const partes: readonly (Parte & { readonly cuantos: number })[] = [
    {
      parte: 'etiqueta',
      rotulo: 'etiqueta',
      numero: etiqueta,
      bits: '',
      cuantos: cifras * 4 - indice - bitsDelByte,
    },
    { parte: 'conjunto', rotulo: 'conjunto', numero: conjunto, bits: '', cuantos: indice },
    { parte: 'desplazamiento', rotulo: 'byte', numero: desplazamiento, bits: '', cuantos: bitsDelByte },
  ];
  return {
    enHexadecimal: hexadecimal(peticion.direccion, cifras),
    partes: partes
      .filter(({ parte, cuantos }) => parte !== 'conjunto' || cuantos > 0)
      .map(({ parte, rotulo, numero, cuantos }) => ({
        parte,
        rotulo,
        numero,
        bits: enBinario(numero, Math.max(1, cuantos)),
      })),
  };
}

/** La columna en la que cae el primer byte pedido, o `null` si no se ha pedido nada o no hay columnas. */
export function columnaPedida(calle: Calle, regla: Regla): number | null {
  const peticion = peticionVisible(calle);
  if (peticion === null || regla.forma === 'fichas') return null;
  const { desplazamiento } = partirDireccion(primerNivel(calle), peticion.direccion);
  return Math.floor(desplazamiento / regla.bytesPorCasilla) % CASILLAS_POR_RENGLON;
}

// — Una línea por dentro ——————————————————————————————————————————————————————————————————————————

export interface Casilla {
  /** El dato que hay en ella, por su posición en el programa. */
  readonly dato: number;
  /** Casilla de la línea en la que empieza y cuántas ocupa. */
  readonly lugar: number;
  readonly ancho: number;
  readonly texto: string;
  readonly valor: number;
  readonly pedido: boolean;
  /** Ya se ha usado desde que la línea entró. Solo se sabe en el primer nivel. */
  readonly usado: boolean;
  /** Aquí pone algo que ya no es lo último que se ha escrito. */
  readonly viejo: boolean;
  /** Aquí pone algo que la memoria todavía no tiene. */
  readonly nuevo: boolean;
}

/** Un valor como se escribe en el dibujo: un número o, si es un puntero, una dirección. */
export const textoDe = ({ configurado, preparado }: Calle, dato: number, valor: number): string =>
  preparado.celdas[dato]?.esPuntero === true
    ? hexadecimal(valor, cifrasDe(configurado))
    : numeroEscrito(valor);

/** Las casillas de una línea con los valores que tiene en un sitio. Lo que no viaja (`null`) no se dibuja. */
export function casillasDe(
  calle: Calle,
  linea: number,
  valores: readonly (number | null)[],
  sitio: 'primer-nivel' | 'otro-nivel' | 'memoria',
): readonly Casilla[] {
  const { preparado, carril } = calle;
  const { bytesPorLinea } = primerNivel(calle);
  const { bytesPorCasilla, forma } = reglaDe(calle);
  const pedidos = pedidosDe(calle);
  const usados = sitio === 'primer-nivel' ? usadosDe(calle).get(linea) : undefined;
  return datosDe(calle, linea).flatMap((dato, posicion) => {
    const valor = valores[posicion] ?? null;
    const celda = preparado.celdas[dato];
    if (valor === null || celda === undefined) return [];
    return [
      {
        dato,
        lugar: forma === 'fichas' ? 0 : (celda.direccion % bytesPorLinea) / bytesPorCasilla,
        ancho: forma === 'fichas' ? 1 : celda.bytes / bytesPorCasilla,
        texto: textoDe(calle, dato, valor),
        valor,
        pedido: pedidos.has(dato),
        usado: usados?.has(dato) === true,
        viejo: carril.escrito[dato] !== valor,
        nuevo: sitio !== 'memoria' && carril.datos.memoria[dato] !== valor,
      },
    ];
  });
}

/** Si las casillas llenan la línea desde el principio, cada una empieza donde acaba la anterior. */
export function sinHuecos(casillas: readonly Casilla[]): boolean {
  let hasta = 0;
  for (const { lugar, ancho } of casillas) {
    if (lugar !== hasta) return false;
    hasta += ancho;
  }
  return true;
}

const topeDe = unaVez(({ preparado }) =>
  preparado.celdas.reduce((mayor, celda) => Math.max(mayor, celda.valor), 99),
);

/** Lo alto que se pinta un número cuando no cabe escrito: de 0 a 1, y vacía la casilla que vale cero. */
const colmoDe = (calle: Calle, valor: number): number =>
  Math.min(1, Math.max(0, valor / topeDe(calle)));

/** Lo alto del dibujo de una línea en pequeño. Un número llega como mucho a ocho décimas, y así se separa del borde. */
export const ALTO_DE_MINIATURA = 10;
const LO_MAS_ALTO = 8;
const LO_USADO = 1.5;

/** Una línea en pequeño, en tres trazos: lo que vale cada número, las casillas ya usadas y la que se pide. */
export interface Miniatura {
  readonly casillas: number;
  readonly tinta: string;
  readonly usadas: string;
  readonly pedidas: string;
}

export function miniaturaDe(calle: Calle, casillas: readonly Casilla[]): Miniatura {
  const { columnas, renglones } = reglaDe(calle);
  /** Un rectángulo apoyado en el suelo por cada casilla. */
  const trazo = (cuales: readonly Casilla[], alto: (una: Casilla) => number): string =>
    cuales
      .map((una) => ({ ...una, sube: Number(alto(una).toFixed(1)) }))
      .filter(({ sube }) => sube > 0)
      .map(({ lugar, ancho, sube }) => `M${lugar} ${ALTO_DE_MINIATURA}v-${sube}h${ancho}v${sube}z`)
      .join('');
  return {
    casillas: columnas * renglones,
    tinta: trazo(
      casillas.filter(({ pedido }) => !pedido),
      ({ valor }) => colmoDe(calle, valor) * LO_MAS_ALTO,
    ),
    usadas: trazo(
      casillas.filter(({ usado, pedido }) => usado && !pedido),
      () => LO_USADO,
    ),
    pedidas: trazo(
      casillas.filter(({ pedido }) => pedido),
      () => ALTO_DE_MINIATURA,
    ),
  };
}

// — Los niveles ———————————————————————————————————————————————————————————————————————————————————

export interface ViaDibujada {
  readonly via: number;
  readonly id: IdPieza;
  readonly etiqueta: number | null;
  readonly sucia: boolean;
  /** La próxima en salir si llega otra línea. */
  readonly proxima: boolean;
  /** Si su etiqueta se ha comparado con la pedida, y qué ha salido. */
  readonly compara: 'igual' | 'distinta' | null;
  readonly copia: CopiaDibujada | null;
}

export interface CopiaDibujada {
  readonly id: IdPieza;
  readonly linea: number;
  readonly casillas: readonly Casilla[];
}

export interface ConjuntoDibujado {
  readonly conjunto: number;
  readonly id: IdPieza;
  /** Con muchos conjuntos, uno en el que aún no ha entrado nada no es una pieza: solo se le guarda el sitio. */
  readonly existe: boolean;
  /** Es donde se busca ahora. */
  readonly buscado: boolean;
  readonly vias: readonly ViaDibujada[];
}

export interface NivelDibujado {
  readonly nivel: number;
  /** Renglones que ocupa entero. Cuando no cabe se ve una ventana. */
  readonly renglones: number;
  readonly id: IdPieza;
  readonly nombre: string;
  readonly dentro: number;
  readonly caben: number;
  /** Lo que ha contestado en este acceso. `null` si no se le ha preguntado, o si aún no se sabe. */
  readonly contesta: 'acierto' | 'fallo' | null;
  readonly conjuntos: readonly ConjuntoDibujado[];
  /** Si no salen todos los conjuntos, la caché entera en pequeño. */
  readonly plano: Plano | null;
}

/** Todos los huecos de un nivel, en columnas por conjuntos, y cuáles están llenos. */
export interface Plano {
  readonly columnas: number;
  readonly filas: number;
  readonly llenos: readonly (readonly [columna: number, fila: number])[];
}

const COLUMNAS_DEL_PLANO = 64;

function planoDe({ vias }: Geometria, conjuntos: readonly { readonly vias: readonly unknown[] }[]): Plano {
  const columnas = Math.min(COLUMNAS_DEL_PLANO, conjuntos.length);
  return {
    columnas,
    filas: vias * Math.ceil(conjuntos.length / columnas),
    llenos: conjuntos.flatMap((conjunto, indice) =>
      conjunto.vias.flatMap((ocupada, via) =>
        ocupada === null ? [] : [[indice % columnas, Math.floor(indice / columnas) * vias + via] as const],
      ),
    ),
  };
}

/** Si un nivel ya ha contestado en el acceso que se está viendo. */
function haContestado({ carril: { enCurso, ultimo } }: Calle, nivel: number): boolean {
  const desde = enCurso?.desde ?? ultimo?.desde;
  if (desde === undefined || (desde !== 'memoria' && nivel > desde)) return false;
  return !(enCurso?.pendientes ?? []).some(
    (suceso) => suceso.tipo === 'consulta' && suceso.nivel === nivel && suceso.para !== 'guardar',
  );
}

/** Las vías que van en un mismo renglón cuando cada línea es una ficha, o cuando la calle es estrecha y es la L2. */
export const FICHAS_POR_RENGLON = 4;

const renglonesDe = (calle: Calle, vias: number): number => {
  const { forma, renglones } = reglaDe(calle);
  return forma === 'fichas' ? Math.ceil(vias / FICHAS_POR_RENGLON) : vias * renglones;
};

export function nivelesDe(calle: Calle): readonly NivelDibujado[] {
  const { configurado, carril, prefijo } = calle;
  const peticion = peticionVisible(calle);
  return configurado.cache.niveles.map((geometria, nivel) => {
    const estado = carril.cache.niveles[nivel]?.conjuntos ?? [];
    const total = conjuntosDe(geometria);
    const partida = peticion === null ? null : partirDireccion(geometria, peticion.direccion);
    const conAlgo = rango(total).filter(
      (indice) => estado[indice]?.vias.some((via) => via !== null) === true,
    );
    const todos = total <= CONJUNTOS_QUE_SE_ENSENAN;
    const existen = new Set(
      todos ? rango(total) : [...conAlgo, ...(partida === null ? [] : [partida.conjunto])],
    );
    const delPrograma = [...reparto(calle).keys()].map((linea) => linea % total);
    const id = `${prefijo}nivel-${nivel + 1}`;
    const contesta = haContestado(calle, nivel);
    return {
      nivel,
      id,
      nombre: geometria.nombre,
      renglones:
        renglonesDe(calle, geometria.vias) *
        sinRepetir(todos ? existen : [...delPrograma, ...existen]).length,
      dentro: estado.reduce((suma, { vias }) => suma + vias.filter((via) => via !== null).length, 0),
      caben: total * geometria.vias,
      contesta: contesta ? ((carril.enCurso ?? carril.ultimo)?.desde === nivel ? 'acierto' : 'fallo') : null,
      plano: todos ? null : planoDe(geometria, estado),
      conjuntos: sinRepetir(todos ? existen : [...delPrograma, ...existen]).map((conjunto) => {
        // A la L2 no se le pregunta hasta que la L1d ha dicho que no.
        const buscado = partida?.conjunto === conjunto && (nivel === 0 || contesta);
        const proxima = proximaVia(configurado.cache, carril.cache, nivel, conjunto);
        const leToca = proxima?.criterio === 'libre' || proxima?.criterio === 'azar' ? null : proxima?.via;
        return {
          conjunto,
          id: `${id}/conjunto-${conjunto}`,
          existe: existen.has(conjunto),
          buscado,
          vias: rango(geometria.vias).map((via) => {
            const ocupada = estado[conjunto]?.vias[via] ?? null;
            const linea = ocupada === null ? null : ocupada.etiqueta * total + conjunto;
            const compara = ocupada?.etiqueta === partida?.etiqueta ? 'igual' : 'distinta';
            return {
              via,
              id: `${id}/conjunto-${conjunto}/via-${via}`,
              etiqueta: ocupada?.etiqueta ?? null,
              sucia: ocupada?.sucia === true,
              proxima: ocupada !== null && leToca === via,
              compara: ocupada !== null && buscado && contesta ? compara : null,
              copia:
                linea === null
                  ? null
                  : {
                      id: `${id}/copia-${linea}`,
                      linea,
                      casillas: casillasDe(
                        calle,
                        linea,
                        copiaDe(carril.datos, nivel, linea)?.valores ?? [],
                        nivel === 0 ? 'primer-nivel' : 'otro-nivel',
                      ),
                    },
            } as const;
          }),
        };
      }),
    };
  });
}

// — Lo que va de camino ———————————————————————————————————————————————————————————————————————————

export interface EnCamino {
  readonly id: IdPieza;
  readonly linea: number;
  readonly sentido: Viaje['sentido'];
  readonly casillas: readonly Casilla[];
  /** Si es la línea entera, con sus partes, o solo lo que se ha escrito en ella. */
  readonly entera: boolean;
}

/** Cómo se llama lo que va de camino: igual que en las piezas del motor. */
function nombreDeCamino(
  { prefijo, configurado, carril }: Calle,
  viaje: Viaje,
): { id: IdPieza; entera: boolean } {
  const { desde, sentido, linea, valores } = viaje;
  if (sentido === 'sube') return { id: `${prefijo}nivel-${desde}/copia-${linea}`, entera: true };
  const seQueda = ubicar(configurado.cache, carril.cache, desde, linea) !== null;
  const entera = !seQueda && !valores.includes(null);
  return { id: `${prefijo}nivel-${desde + 1}/${entera ? 'copia' : 'escritura'}-${linea}`, entera };
}

/** Las líneas que han salido de un sitio y no han llegado a otro. El dato que sube al núcleo va aparte. */
export const lineasEnCamino = (calle: Calle): readonly EnCamino[] =>
  calle.carril.datos.viajes
    .filter(({ desde, sentido }) => sentido === 'baja' || desde > 0)
    .map((viaje) => ({
      ...nombreDeCamino(calle, viaje),
      linea: viaje.linea,
      sentido: viaje.sentido,
      casillas: casillasDe(calle, viaje.linea, viaje.valores, 'otro-nivel'),
    }));

/** El dato que sube al núcleo, escrito, o `null` si no hay ninguno de camino. */
export function datoPedido(calle: Calle): string | null {
  const viaje = calle.carril.datos.viajes.find(({ desde, sentido }) => sentido === 'sube' && desde === 0);
  const peticion = peticionVisible(calle);
  if (viaje === undefined || peticion === null) return null;
  const { celda } = peticion;
  const valor = celda === null ? null : (viaje.valores[datosDe(calle, viaje.linea).indexOf(celda)] ?? null);
  return celda === null || valor === null ? 'un byte' : textoDe(calle, celda, valor);
}

// — Qué ha pasado en este paso ————————————————————————————————————————————————————————————————————

/** Quién entra en el primer nivel en este paso y a quién echa: «la línea 8 echa a la 0». */
export function relevoDe(calle: Calle, sucesos: readonly SucesoDeMesa[], indice: number): string | null {
  if (calle.carril.enCurso !== null) return null;
  const movimientos = sucesos
    .filter(({ carril }) => carril === indice)
    .flatMap((suceso) => suceso.movimientos);
  const lineasDeTipo = (tipo: 'relleno' | 'expulsion'): readonly number[] =>
    movimientos.flatMap((suceso) => (suceso.tipo === tipo && suceso.nivel === 0 ? [suceso.linea] : []));
  const [entran, salen] = [lineasDeTipo('relleno'), lineasDeTipo('expulsion')];
  if (entran.length === 0) return null;
  if (entran.length > 1) {
    return `entran ${entran.length} líneas${salen.length === 0 ? '' : ` y ${salen.length === 1 ? 'sale' : 'salen'} ${salen.length}`}`;
  }
  return salen.length === 0
    ? `entra la ${calle.estrecha ? '' : 'línea '}${entran.join('')}`
    : calle.estrecha
      ? `entra la ${entran.join('')}, sale la ${salen.join('')}`
      : `la línea ${entran.join('')} echa a la ${salen.join('')}`;
}

/** Cómo ha acabado lo que se ha pedido: «acierto», «fallo de conflicto» o, en una vuelta, cuántos fallos. */
export function veredictoDe(calle: Calle): string | null {
  const { carril, antes } = calle;
  if (carril.enCurso !== null) {
    if (!haContestado(calle, 0)) return null;
    return NOMBRE_DE_MARCA[carril.enCurso.clase ?? 'acierto'];
  }
  if (carril.ultimo === null) return null;
  const nuevas = antes === null || !haMovido(calle) ? [] : carril.marcas.slice(antes.marcas.length);
  if (nuevas.length <= 1) return NOMBRE_DE_MARCA[carril.ultimo.marca];
  const fallos = nuevas.filter((marca) => marca !== 'acierto').length;
  return fallos === 0 ? `${nuevas.length} aciertos` : `${contar(fallos, 'fallo')} en ${nuevas.length}`;
}

/** Cuántas rayas caben en la tira de los accesos. Con más accesos, cada una cuenta varios. */
const RAYAS = 128;

export interface Raya {
  /** De los accesos que cuenta, qué parte ha fallado. */
  readonly fallos: number;
}

/** Los accesos ya hechos, en orden, y cuántas rayas ocupará el programa entero. */
export function rayasDe({ carril: { marcas }, preparado: { pasos } }: Calle): {
  readonly rayas: readonly Raya[];
  readonly caben: number;
} {
  const total = Math.max(pasos.length, marcas.length);
  const porRaya = Math.max(1, Math.ceil(total / RAYAS));
  return {
    caben: Math.ceil(total / porRaya),
    rayas: rango(Math.ceil(marcas.length / porRaya)).map((raya) => {
      const suyas = marcas.slice(raya * porRaya, (raya + 1) * porRaya);
      return { fallos: suyas.filter((marca) => marca !== 'acierto').length / suyas.length };
    }),
  };
}

// — La caché sin conjuntos ————————————————————————————————————————————————————————————————————————

/** Las líneas que tendría la misma caché sin conjuntos, de la última que se ha usado a la que lleva más sin usarse. */
export function gemelaDe(calle: Calle): {
  readonly lineas: readonly { readonly linea: number; readonly pedida: boolean }[];
  readonly caben: number;
} {
  const pedidas = lineasPedidas(calle);
  return {
    caben: lineasDe(primerNivel(calle)),
    lineas: calle.carril.cache.niveles[0].equivalente.map((linea) => ({ linea, pedida: pedidas.has(linea) })),
  };
}

// — La memoria ————————————————————————————————————————————————————————————————————————————————————

export interface LineaDeMemoria {
  readonly id: IdPieza;
  readonly linea: number;
  readonly pedida: boolean;
  /** En qué niveles hay ahora una copia de ella. */
  readonly copias: readonly number[];
  readonly casillas: readonly Casilla[];
}

export interface BloqueDeMemoria {
  /** El nombre de la lista o de la matriz que ocupa estas líneas. */
  readonly nombre: string;
  readonly lineas: readonly LineaDeMemoria[];
}

/** Las líneas de la memoria con datos del programa, repartidas por la lista o la matriz a la que pertenecen. */
export function memoriaDe(calle: Calle): readonly BloqueDeMemoria[] {
  const { configurado, carril, preparado, prefijo } = calle;
  const pedidas = lineasPedidas(calle);
  const bloques = Map.groupBy(
    [...reparto(calle)],
    ([, datos]) => /^\w+/u.exec(preparado.celdas[datos[0] ?? 0]?.nombre ?? '')?.[0] ?? '',
  );
  return [...bloques].map(([nombre, lineas]) => ({
    nombre,
    lineas: lineas.map(([linea, datos]) => ({
      id: `${prefijo}memoria/linea-${linea}`,
      linea,
      pedida: pedidas.has(linea),
      copias: configurado.cache.niveles.flatMap((_, nivel) =>
        ubicar(configurado.cache, carril.cache, nivel, linea) === null ? [] : [nivel],
      ),
      casillas: casillasDe(
        calle,
        linea,
        datos.map((dato) => carril.datos.memoria[dato] ?? 0),
        'memoria',
      ),
    })),
  }));
}

// — La clave —————————————————————————————————————————————————————————————————————————————————————

export type Signo = 'proxima' | 'usada' | 'copiada' | 'sucia';

/** Los signos que pueden salir en este dibujo y lo que quieren decir. */
export function claveDe(calle: Calle): readonly (readonly [Signo, string])[] {
  const { configurado, preparado } = calle;
  const [nivel] = configurado.cache.niveles;
  const escribe = preparado.pasos.some(({ acceso }) => acceso.tipo !== 'lectura');
  return [
    ...(nivel.vias > 1 && nivel.reemplazo !== 'azar' ? [['proxima', 'saldrá antes'] as const] : []),
    ['usada', 'ya usado'],
    ...(escribe && nivel.escritura === 'diferida' ? [['sucia', 'sucia'] as const] : []),
    ['copiada', `copiada en la ${nivel.nombre}`],
  ];
}
