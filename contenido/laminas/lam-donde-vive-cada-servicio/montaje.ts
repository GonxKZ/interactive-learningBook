/**
 * Tres ordenadores iguales y tres maneras de repartir los permisos.
 *
 * Cada isla es un ordenador, con los programas delante y el disco al fondo. El suelo de oro es donde se tienen todos los
 * permisos, y las paredes separan la memoria de cada uno. En el monolítico, los servicios comparten el oro y no hay
 * paredes entre ellos. En el micronúcleo, cada servicio está en su caja, fuera del oro. En el exonúcleo van dentro del
 * propio programa. El mismo servicio lleva el mismo dibujo en las tres, para encontrarlo de un vistazo.
 *
 * La bola que brilla es lo que se ha pedido, y lleva debajo el oro mientras lo atiende el núcleo. La bandera levantada es
 * la de quien tiene el procesador. Los cuadros oscuros de cada programa son los huecos de su memoria, y encima van sus
 * páginas. Qué pasa en cada caso está en `casos.ts`, y las piezas de papel, en `solidos.ts`.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { MENSAJES } from './casos.ts';
import type { Estado, Exo, Mensaje, Micro, Mono } from './casos.ts';
import lamina from './lamina.ts';
import {
  bandera,
  caja,
  cara,
  cartel,
  casillas,
  cilindro,
  colorDe,
  copiaDelBloque,
  dentroDe,
  dibujo,
  disco,
  EN_EL_ORO,
  EN_SU_CAJA,
  EN_SU_SITIO,
  ENCIMA,
  enElDisco,
  enElMastil,
  enLaCasilla,
  enLaCuadricula,
  enLaEsquina,
  hilo,
  hiloQueSale,
  ISLA,
  ISLA_X,
  JUNTO,
  letra,
  mancha,
  NOMBRE,
  ORO,
  PAGINA,
  pagina,
  paginaDe,
  paredes,
  peticion,
  pieDe,
  placaDelDisco,
  REPARTO,
  servicio,
  sitio,
  sobre,
  SUELTO,
  tapa,
  tarjeta,
  tintaSobre,
  trozo,
  tumbar,
} from './solidos.ts';
import type { Diseno, Fila, Pieza, Sitio, Tramo } from './solidos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/* ---- Dónde está cada cosa ---- */

const MONO = {
  programa: sitio('mono', -4.4, 8.7, 7.4, 6.4, EN_SU_CAJA),
  otro: sitio('mono', 4.5, 8.7, 7.2, 6.4, EN_SU_CAJA),
  archivos: sitio('mono', -3.85, -0.95, 7.3, 4.5, EN_EL_ORO),
  memoria: sitio('mono', 3.85, -0.95, 7.3, 4.5, EN_EL_ORO),
  red: sitio('mono', -3.85, -5.85, 7.3, 4.5, EN_EL_ORO),
  controlador: sitio('mono', 3.85, -5.85, 7.3, 4.5, EN_EL_ORO),
} as const;
const MICRO = {
  programa: sitio('micro', -4.4, 8.7, 7.4, 6.4, EN_SU_CAJA),
  paginador: sitio('micro', 4.5, 8.7, 7.2, 6.4, EN_SU_CAJA),
  archivos: sitio('micro', -4.4, -5.3, 7.4, 5.2, EN_SU_CAJA),
  controlador: sitio('micro', 4.5, -5.3, 7.2, 5.2, EN_SU_CAJA),
  mensajes: sitio('micro', -4.65, 0.3, 6.5, 3.5, EN_EL_ORO, 0.5),
  hilos: sitio('micro', 1.1, 0.3, 4.6, 3.5, EN_EL_ORO, 0.5),
  espacios: sitio('micro', 5.75, 0.3, 4.4, 3.5, EN_EL_ORO, 0.5),
} as const;
const EXO = {
  programa: sitio('exo', -2.9, 7.9, 10.9, 8.5, EN_SU_CAJA, 0.4),
  otro: sitio('exo', 6, 7.9, 4.7, 8.5, EN_SU_CAJA, 0.4),
  archivos: sitio('exo', -5.35, 5.65, 4.7, 3.5, 1.4),
  memoria: sitio('exo', -0.45, 5.65, 4.7, 3.5, 1.4),
  comprobar: sitio('exo', -4.9, -0.85, 6.3, 3.1, EN_EL_ORO, 0.5),
  retirar: sitio('exo', -4.9, -4.2, 6.3, 3.1, EN_EL_ORO, 0.5),
  duenos: sitio('exo', 3.35, -2.5, 9.5, 6.5, EN_EL_ORO, 0.5),
} as const;

/** Las casillas de memoria de cada programa. */
const FILAS = {
  mono: { donde: MONO.programa, cuantas: 4, dx: 0, dz: 0.3 },
  'el-otro-del-mono': { donde: MONO.otro, cuantas: 4, dx: 0, dz: 0.3 },
  micro: { donde: MICRO.programa, cuantas: 4, dx: 0, dz: 0.3 },
  paginador: { donde: MICRO.paginador, cuantas: 4, dx: 0, dz: 0.3 },
  exo: { donde: EXO.programa, cuantas: 4, dx: -0.4, dz: 2.1 },
  'el-otro-del-exo': { donde: EXO.otro, cuantas: 2, dx: 0.7, dz: 2.1 },
} as const satisfies Readonly<Record<string, Fila>>;

/** Lo leído se le deja al programa en su tercera página. */
const LEIDO = 2;
/** Lo justo para que una cosa quede encima de una página. */
const SOBRE_LA_PAGINA = 0.27;
/** Los hilos llegan al borde de detrás de su página, para que se lea lo que lleva escrito. */
const alBordeDe = (fila: Fila, cual: number): V3 => {
  const [x, y, z] = enLaCasilla(fila, cual, 0.3);
  return [x, y, z - PAGINA.fondo / 2];
};

const enElSuelo = (isla: Diseno, x: number, z: number): V3 => [ISLA_X[isla] + x, EN_EL_ORO, z];

/** El código de un programa y su primera línea, para los hilos que salen de él. */
const delCodigo = (programa: Sitio): V3 => sobre(programa, 1.2, -1.35, 0.12);
/** Lo más lejos que llega quien apunta fuera de su memoria: la pared de atrás. */
const enLaPared = ({ x, z, fondo }: Sitio): V3 => [x + 1.2, ISLA.alto + 1.55, z - fondo / 2 - 0.25];

/* ---- Lo común a las tres islas ---- */

const TITULO: Readonly<Record<Diseno, readonly [pieza: string, texto: string]>> = {
  mono: ['monolitico', 'Monolítico'],
  micro: ['micronucleo', 'Micronúcleo'],
  exo: ['exonucleo', 'Exonúcleo'],
};

const isla = (cual: Diseno): Solido =>
  caja(`isla-${cual}`, TITULO[cual][0], [ISLA_X[cual], 0, 0], [ISLA.ancho, ISLA.alto, ISLA.fondo], 'carton', {
    tono: -0.1,
    impresos: [letra(TITULO[cual][1], 1.6, [0, 13.5])],
  });

/**
 * El suelo de quien tiene todos los permisos. Lo grande que es se ve de un vistazo. Su nombre va en una lámina suelta,
 * que al separarse las piezas se corre hacia atrás para que no lo tapen las de delante.
 */
const suelo = (
  cual: Diseno,
  pieza: string,
  {
    desde,
    hasta,
    lado = 0,
    seCorre,
  }: Readonly<Record<'desde' | 'hasta' | 'seCorre', number>> & { readonly lado?: number },
): readonly Solido[] => [
  caja(
    `oro-${cual}`,
    pieza,
    [ISLA_X[cual], ISLA.alto, (desde + hasta) / 2],
    [16.8, ORO, hasta - desde],
    'oro',
  ),
  caja(
    `nombre-del-oro-${cual}`,
    pieza,
    [ISLA_X[cual] + lado, EN_EL_ORO, hasta - 0.88],
    [4.4, 0.02, 1.5],
    'oro',
    { aparte: [0, 0, -seCorre], turno: 0.5, impresos: [letra('núcleo', 1.42, [0, 0])] },
  ),
];

/* ---- El monolítico ---- */

const PAQUETE: Readonly<Record<Mono['paquete'], readonly [pieza: string, en: V3]>> = {
  no: ['mono-red', dentroDe(MONO.red)],
  red: ['mono-red', sobre(MONO.red, 2.5, -1)],
  memoria: ['mono-memoria', sobre(MONO.memoria, -2.55, -1.05)],
  programa: ['mono-programa', enLaCasilla(FILAS.mono, LEIDO, SOBRE_LA_PAGINA)],
};
/** Donde el núcleo tiene las páginas que no son de nadie. */
const sinDueno = (cuantas: number): V3 => sobre(MONO.memoria, 2.65, -1.05, cuantas * SOBRE_LA_PAGINA);

function paginasDelMono({ libre, primera, guardada, cerrado }: Mono): readonly Solido[] {
  const enLaSuya = (cual: number, dy = 0): V3 =>
    cerrado ? sinDueno(cual + 1) : enLaCasilla(FILAS.mono, cual, dy);
  const dePrimera: Readonly<Record<Mono['primera'], readonly [Pieza, V3]>> = {
    tuya: ['mono-programa', enLaSuya(0)],
    elegida: ['mono-memoria', enLaSuya(0, 0.9)],
    'del-otro': [undefined, enLaCasilla(FILAS['el-otro-del-mono'], 3)],
  };
  const [suya, en] = dePrimera[primera];
  return [
    pagina('mono-pagina-1', suya, en, primera === 'del-otro' ? '000' : ''),
    ...[1, 2].map((i) => pagina(`mono-pagina-${String(i + 1)}`, 'mono-programa', enLaSuya(i))),
    ...[0, 1, 2].map((i) =>
      pagina(`mono-pagina-del-otro-${String(i + 1)}`, undefined, enLaCasilla(FILAS['el-otro-del-mono'], i)),
    ),
    // Lo que había en la página que se quita. Hasta que se guarda va dentro de ella.
    caja(
      'mono-guardada',
      guardada ? 'mono-aparato' : suya,
      guardada ? enElDisco('mono', 9, 0.34) : [en[0], en[1] + 0.03, en[2]],
      [0.9, 0.18, 0.9],
      'silicio',
      guardada ? { luz: 0.6, ...SUELTO } : { aparte: JUNTO, turno: 0.5 },
    ),
    pagina(
      'mono-pagina-libre',
      libre === 'tuya' ? 'mono-programa' : 'mono-memoria',
      libre === 'tuya' ? enLaCasilla(FILAS.mono, 3) : sinDueno(0),
      libre === 'libre' ? '' : '000',
    ),
  ];
}

function monolitico({ mono }: Estado): readonly Solido[] {
  const { va, hilos, corre, averia, paquete } = mono;
  const parado = averia >= 2;
  const roto = averia >= 1;
  const caido = (id: keyof typeof MONO, grados: number, solidos: readonly Solido[]): readonly Solido[] =>
    parado || (roto && id === 'archivos') ? tumbar(solidos, pieDe(MONO[id]), [0, 0, grados]) : solidos;
  const lugar: Readonly<Record<Mono['va'], V3>> = {
    programa: enLaEsquina(MONO.programa),
    otro: enLaEsquina(MONO.otro),
    nucleo: enElSuelo('mono', -4.4, 2.65),
    archivos: enLaEsquina(MONO.archivos),
    // Pegada al chip, para no tapar el nombre de la de detrás.
    memoria: sobre(MONO.memoria, 0.4, -0.55, 0.1),
    controlador: enLaEsquina(MONO.controlador),
    disco: sobre(placaDelDisco('mono'), 3.6, -1.5),
  };
  const nucleo: Sitio = { ...MONO.archivos, x: ISLA_X.mono, z: -3.4, ancho: 15.4, fondo: 9.7 };
  const codigo = delCodigo(MONO.programa);
  const aDonde: Readonly<Record<Mono['apunta'], Tramo | null>> = {
    nada: null,
    cuarta: [codigo, alBordeDe(FILAS.mono, 3)],
    disco: [codigo, enLaPared(MONO.programa)],
  };
  const [suyo, dondeEsta] = PAQUETE[paquete];
  const [deLasPaginas, laLibre] = [paginasDelMono(mono).slice(0, -1), paginasDelMono(mono).slice(-1)];
  return [
    isla('mono'),
    ...suelo('mono', 'mono-nucleo', { desde: -8.8, hasta: 3.5, seCorre: 1 }),
    ...paredes('paredes-del-nucleo-mono', 'mono-nucleo', nucleo, EN_EL_ORO, 1.5, {
      delante: 0.6,
      material: 'carton',
    }),
    ...paredes('paredes-del-programa-mono', 'mono-programa', MONO.programa, ISLA.alto, 1.5),
    ...paredes('paredes-del-otro-mono', undefined, MONO.otro, ISLA.alto, 1.5),
    ...servicio('mono-programa', 'mono-programa', MONO.programa, 'programa', 'Tu programa', 1.15),
    ...servicio('mono-otro', undefined, MONO.otro, 'programa', 'otro', 1.15),
    ...bandera('mono-programa', 'mono-programa', enElMastil(MONO.programa), corre === 'tuyo'),
    ...bandera('mono-otro', undefined, enElMastil(MONO.otro), corre === 'otro'),
    casillas('casillas-mono', 'mono-programa', FILAS.mono),
    casillas('casillas-del-otro-mono', undefined, FILAS['el-otro-del-mono']),
    ...deLasPaginas,
    ...caido(
      'archivos',
      9,
      servicio('mono-archivos', 'mono-archivos', MONO.archivos, 'archivos', 'archivos'),
    ),
    ...caido('memoria', 6, [
      ...servicio('mono-memoria', 'mono-memoria', MONO.memoria, 'memoria', 'memoria'),
      ...laLibre,
    ]),
    ...caido('red', 7, [
      ...servicio('mono-red', 'mono-red', MONO.red, 'red', 'red'),
      // El cable entra por la izquierda, por encima de las paredes.
      hilo(
        'mono-cable-de-la-calle',
        'mono-red',
        [[ISLA_X.mono - 8.9, 2.5, -6.9], sobre(MONO.red, -1.4, -1.05, 1.1)],
        0.2,
        paquete === 'red',
        { radio: 0.12, ...SUELTO },
      ),
    ]),
    ...caido(
      'controlador',
      5,
      servicio('mono-disco', 'mono-disco', MONO.controlador, 'controlador', 'controlador'),
    ),
    // El error escribe en lo de al lado, porque nada lo separa.
    mancha(
      'mancha-mono',
      'mono-archivos',
      roto ? sobre(MONO.memoria, -2.1, -0.95, 0.05) : [MONO.archivos.x, EN_EL_ORO + 0.1, MONO.archivos.z],
      roto ? 3 : 1,
      roto ? ENCIMA : JUNTO,
    ),
    tapa('parado', 'mono-nucleo', parado, [ISLA_X.mono, 3.6, -3], [15.6, 3.2], 'parado'),
    tapa('cerrado-mono', 'mono-programa', mono.cerrado, [MONO.programa.x, 3.4, 7.6], [6.6, 3], 'cerrado'),
    cartel(
      'mono-no',
      'mono-archivos',
      mono.negado,
      { en: sobre(MONO.archivos, -2.55, -1, 0.05), guardado: dentroDe(MONO.archivos), ancho: 1.9 },
      'no',
    ),
    caja('paquete', suyo, dondeEsta, paquete === 'no' ? [0.6, 0.1, 0.4] : [1.9, 0.35, 1.15], 'papel', {
      luz: paquete === 'no' ? 0 : 0.8,
      impresos: paquete === 'no' ? [] : [letra('80', 0.85, [0, 0])],
      ...SUELTO,
      ...(paquete === 'no' && { aparte: JUNTO, turno: 0.5 }),
    }),
    ...disco('mono', { bloque: 1, leyendo: mono.leyendo, numeros: mono.pedido ? [1] : [] }),
    copiaDelBloque('mono', 'mono-memoria', 1, mono.copia ? sobre(MONO.memoria, -2.55, -1.05) : null),
    trozo(
      'mono',
      'mono-programa',
      dentroDe(MONO.memoria),
      mono.trozo ? enLaCasilla(FILAS.mono, LEIDO, SOBRE_LA_PAGINA) : null,
    ),
    hiloQueSale('mono-apunta', 'mono-programa', aDonde[mono.apunta], codigo, 0.5),
    hiloQueSale(
      'mono-apunta-el-otro',
      undefined,
      mono.apuntaElOtro ? [delCodigo(MONO.otro), alBordeDe(FILAS['el-otro-del-mono'], 3)] : null,
      delCodigo(MONO.otro),
      0.5,
    ),
    hilo(
      'mono-entra',
      'mono-programa',
      [sobre(MONO.programa, -1.2, -3.1), sobre(MONO.archivos, -2.6, 2.35)],
      1.6,
      hilos.includes('entra'),
    ),
    hilo(
      'mono-mira',
      'mono-archivos',
      [sobre(MONO.archivos, 3.2, -0.2), sobre(MONO.memoria, -3.2, -0.2)],
      0.5,
      hilos.includes('mira'),
    ),
    hilo(
      'mono-llama',
      'mono-archivos',
      [sobre(MONO.archivos, 1.4, -1.9), sobre(MONO.controlador, -3.2, 1)],
      0.9,
      hilos.includes('llama'),
    ),
    hilo(
      'mono-ordena',
      'mono-disco',
      [sobre(MONO.controlador, 0, -2), sobre(placaDelDisco('mono'), 0, 2.2)],
      1.2,
      hilos.includes('ordena'),
    ),
    ...peticion('mono', lugar[va], va !== 'programa' && va !== 'otro' && va !== 'disco'),
  ];
}

/* ---- El micronúcleo ---- */

interface Carta {
  readonly texto: string;
  /** Quién lo manda. El aviso lo escribe el núcleo cuando interrumpe el disco. */
  readonly de: 'programa' | 'archivos' | 'controlador' | 'disco';
  readonly a: 'programa' | 'archivos' | 'controlador';
  /** Por dónde entra y sale de cada tarjeta su hilo, contado desde el centro. */
  readonly borde: number;
  /** Dónde se apoya en la tarjeta de quien lo recibe. */
  readonly cae: readonly [dx: number, dz: number, dy: number];
}
export const CARTAS: Readonly<Record<Mensaje, Carta>> = {
  'mensaje-1': { texto: '1', de: 'programa', a: 'archivos', borde: -2.6, cae: [-2.6, -0.4, 0] },
  'mensaje-2': { texto: '2', de: 'archivos', a: 'controlador', borde: -2.55, cae: [-2.55, 0.1, 0] },
  aviso: { texto: 'aviso', de: 'disco', a: 'controlador', borde: 2.35, cae: [2.35, 0.1, 0] },
  'mensaje-3': { texto: '3', de: 'controlador', a: 'archivos', borde: 2.6, cae: [2.6, -0.4, 0] },
  'mensaje-4': { texto: '4', de: 'archivos', a: 'programa', borde: 2.6, cae: [-0.1, -2, 0.25] },
};

/** Dónde sale cada uno, al separarse las piezas, si todavía no se ha mandado: a un sitio libre de quien lo va a mandar. */
const ASOMA: Readonly<Record<Mensaje, readonly [dx: number, dz: number, dy: number]>> = {
  'mensaje-1': [-0.1, -2, 0.8],
  'mensaje-2': [-2.6, -0.4, 0.05],
  aviso: [3.4, -1.5, 0.05],
  'mensaje-3': [-2.55, 0.1, 0.05],
  'mensaje-4': [2.6, -0.4, 0.05],
};
/** El nombre de los que están detrás del núcleo se aparta del borde por el que les llegan los hilos. */
const LEJOS_DEL_BORDE = { dz: 0.95 } as const;
/** El borde de una tarjeta que da al núcleo. Por ahí entran y salen los hilos, sin cruzar su nombre. */
const enElBorde = (donde: Sitio, dx: number): V3 =>
  sobre(donde, dx, (donde.fondo / 2 + 0.1) * (donde.z > 0 ? -1 : 1));
/** Un mensaje que ya ha llegado. */
const PASADO = { radio: 0.07, luz: 0.3 } as const;
/** Por dónde pasa cada mensaje dentro del núcleo. */
const alBuzon = (i: number): number => -2.75 + i * 1.375;
const buzon = (i: number): V3 => sobre(MICRO.mensajes, alBuzon(i), -0.3);
const SOBRE = { corto: [2.1, 0.3, 1.7], largo: [2.4, 0.3, 1.7] } as const;

function sobres({ sobres: mandados, controlador }: Micro): readonly Solido[] {
  return MENSAJES.flatMap((id, i): readonly Solido[] => {
    const { texto, de, a, borde, cae } = CARTAS[id];
    const donde = mandados[id];
    const quien = de === 'disco' ? placaDelDisco('micro') : MICRO[de];
    const [dx, dz, dy] = cae;
    const [asomaX, asomaZ, asomaY] = ASOMA[id];
    const enElNucleo = buzon(i);
    const sitios = {
      // Los dos del servidor de archivos esperan uno encima de otro.
      'sin-mandar': [quien.x, quien.base + (id === 'mensaje-4' ? 0.37 : 0.05), quien.z],
      // Encima de los hilos, que entran y salen por debajo, y sin salirse de la tarjeta.
      dentro: sobre(MICRO.mensajes, Math.max(-2.1, Math.min(2.1, alBuzon(i))), -0.3, 1.1),
      entregado: sobre(MICRO[a], dx, dz, dy + (a === 'controlador' && controlador === 'roto' ? 0.35 : 0)),
    } as const satisfies Readonly<Record<string, V3>>;
    // El hilo de cada mensaje va del que lo manda al núcleo y del núcleo al que lo recibe.
    const desde =
      de === 'disco' ? sobre(quien, 1, 2.2) : enElBorde(quien, borde * (de === 'programa' ? 1.12 : 0.6));
    const hasta = enElBorde(MICRO[a], borde * (a === 'programa' ? 0.95 : 1));
    const tramos = [
      ['sale', [desde, enElNucleo], de === 'disco' ? 2.1 : 1.2],
      ['llega', [enElNucleo, hasta], 1.2],
    ] as const satisfies readonly (readonly [string, Tramo, number])[];
    return [
      caja(
        `sobre-${id}`,
        id,
        sitios[donde ?? 'sin-mandar'],
        texto.length > 1 ? SOBRE.largo : SOBRE.corto,
        'papel',
        {
          tono: 0.45,
          luz: donde === 'dentro' ? 1 : 0.1,
          aparte:
            donde === undefined
              ? [asomaX, JUNTO[1] + cara(quien) + asomaY - sitios['sin-mandar'][1], asomaZ]
              : SUELTO.aparte,
          turno: 0.2,
          impresos: [letra(texto, texto.length > 1 ? 0.85 : 1.3, [0, 0])],
        },
      ),
      // Los que ya han pasado se quedan finos.
      ...tramos.map(([tramo, suyo, arco]) =>
        hiloQueSale(
          `${id}-${tramo}`,
          id,
          donde === undefined ? null : suyo,
          suyo[0],
          arco,
          donde === 'dentro' ? {} : PASADO,
        ),
      ),
      // Un sello por cada mensaje que ha pasado por aquí.
      cilindro(
        `sello-${id}`,
        'micro-nucleo',
        donde === undefined ? [enElNucleo[0], EN_EL_ORO, enElNucleo[2]] : enElNucleo,
        [0.8, 0.22, 0.8],
        'cobre',
        { ...SUELTO, turno: 0.2 },
      ),
    ];
  });
}

/** El mensaje que escribe el núcleo cuando un programa toca una página que no tiene. */
function elDelFallo({ falta }: Micro): readonly Solido[] {
  const sale = sobre(MICRO.mensajes, 2.9, 1.3);
  const donde: Readonly<Record<Micro['falta'], V3>> = {
    no: dentroDe(MICRO.mensajes),
    dentro: sobre(MICRO.mensajes, 0.6, 0.25, 0.9),
    entregado: sobre(MICRO.paginador, 0, -2, 0.62),
  };
  return [
    caja(
      'sobre-falta',
      falta === 'entregado' ? 'micro-paginador' : 'micro-mensajes',
      donde[falta],
      falta === 'no' ? [0.6, 0.1, 0.4] : SOBRE.largo,
      'papel',
      {
        tono: 0.45,
        luz: falta === 'dentro' ? 1 : 0,
        ...(falta === 'no' ? { aparte: JUNTO, turno: 0.5 } : SUELTO),
        impresos: falta === 'no' ? [] : [letra('falta', 0.85, [0, 0])],
      },
    ),
    hiloQueSale(
      'falta-llega',
      'micro-mensajes',
      // Pasa por delante de «turnos», sin cruzar el nombre.
      falta === 'no' ? null : [sale, enElBorde(MICRO.paginador, -2.6)],
      sale,
      0.7,
      falta === 'dentro' ? {} : PASADO,
    ),
  ];
}

/** Las páginas de tu programa, las del paginador y el mapa que las junta. */
function paginasDelMicro({ prestada, apunta, va }: Micro): readonly Solido[] {
  const [suya, deRepuesto] = [FILAS.micro, FILAS.paginador];
  const donde: Readonly<Record<Micro['prestada'], readonly [string, V3]>> = {
    no: ['micro-paginador', enLaCasilla(deRepuesto, 3, 0.02)],
    elegida: ['micro-paginador', enLaCasilla(deRepuesto, 3, 0.9)],
    puesta: ['micro-programa', enLaCasilla(suya, 3)],
  };
  const [quien, en] = donde[prestada];
  const mapa = sobre(MICRO.espacios, -0.95, -0.5, 0.35);
  // Quien se ha topado con ella la ve crecer.
  const topa = apunta === 'otro' && va !== 'programa';
  return [
    casillas('casillas-micro', 'micro-programa', suya),
    casillas('casillas-del-paginador', 'micro-paginador', deRepuesto),
    ...[0, 1, 2].map((i) => pagina(`micro-pagina-${String(i + 1)}`, 'micro-programa', enLaCasilla(suya, i))),
    ...[0, 1, 2, 3].map((i) =>
      pagina(`micro-pagina-del-paginador-${String(i + 1)}`, 'micro-paginador', enLaCasilla(deRepuesto, i)),
    ),
    // La misma página en dos mapas: el paginador no se queda sin ella.
    caja('micro-prestada', quien, en, [1.33, 0.24, 1.28], 'silicio', {
      tono: 0.15,
      luz: prestada === 'no' ? 0 : 0.6,
      aparte: JUNTO,
      turno: 0.5,
    }),
    // La separación, dos memorias con una pared en medio. En la de la izquierda se ve el mapa de tu programa.
    ...[-1, 1].map((lado) =>
      caja(
        `memoria-separada-${String(lado)}`,
        'micro-espacios',
        sobre(MICRO.espacios, lado * 0.95, -0.5),
        [1.3, 0.35, 1.5],
        'silicio',
        SUELTO,
      ),
    ),
    ...[0, 1, 2, 3].map((i): Solido => {
      const apuntada = i < 3 || prestada === 'puesta';
      return caja(
        `mapa-${String(i + 1)}`,
        'micro-espacios',
        [
          mapa[0] - 0.3 + (i % 2) * 0.6,
          apuntada ? mapa[1] : mapa[1] - 0.25,
          mapa[2] - 0.33 + Math.floor(i / 2) * 0.66,
        ],
        [0.45, 0.12, 0.5],
        'papel',
        { luz: i === 3 && apuntada ? 1 : 0, ...SUELTO },
      );
    }),
    caja(
      'pared-de-la-separacion',
      'micro-espacios',
      sobre(MICRO.espacios, 0, -0.5),
      [0.2, topa ? 2.4 : 1, 1.9],
      'oro',
      SUELTO,
    ),
  ];
}

/** La rueda de los turnos y su aguja, que señala a quien tiene el procesador. */
function turnos({ corre }: Micro): readonly Solido[] {
  const [x, y, z] = sobre(MICRO.hilos, 0, -0.5, 0.4);
  const hacia = corre === 'nadie' ? null : Math.atan2(MICRO[corre].x - x, MICRO[corre].z - z);
  return [
    cilindro('rueda-de-turnos', 'micro-hilos', sobre(MICRO.hilos, 0, -0.5), [1.9, 0.4, 1.9], 'cobre', SUELTO),
    caja(
      'aguja-de-turnos',
      'micro-hilos',
      hacia === null ? [x, y, z] : [x + 0.42 * Math.sin(hacia), y, z + 0.42 * Math.cos(hacia)],
      hacia === null ? [0.5, 0.14, 0.5] : [0.24, 0.14, 1],
      'laca',
      { giro: [0, hacia === null ? 0 : (hacia * 180) / Math.PI, 0], ...SUELTO },
    ),
  ];
}

/** Lo que se cuenta de cada mensaje, delante de todo. */
function cuentas({ cuenta }: Micro): readonly Solido[] {
  const [cruces = 0, copias = 0] = cuenta ?? [];
  const placa = (id: string, x: number, ancho: number, texto: string): Solido =>
    caja(
      id,
      'micro-mensajes',
      cuenta === null ? [ISLA_X.micro + x, 0.2, 3.1] : enElSuelo('micro', x, 3.1),
      cuenta === null ? [1, 0.1, 0.5] : [ancho, 0.3, 1.2],
      'papel',
      {
        aparte: EN_SU_SITIO,
        turno: 0.9,
        impresos: cuenta === null ? [] : [letra(texto, 0.85, [0, 0])],
      },
    );
  return [
    placa('cuenta-de-cruces', -4.75, 3.8, `${String(cruces)} cruces`),
    placa('cuenta-de-copias', 0.4, 4, `${String(copias)} ${copias === 1 ? 'copia' : 'copias'}`),
  ];
}

/** Los dos servicios que se pueden caer: el que hay, el que lo sustituye y su bandera. */
function servicioQueSeCae(
  id: 'micro-archivos' | 'micro-disco',
  donde: Sitio,
  estado: 'bien' | 'roto' | 'fuera' | 'nuevo',
  corre: boolean,
): readonly Solido[] {
  const cual = id === 'micro-archivos' ? 'archivos' : 'controlador';
  const resto = cual === 'archivos' ? LEJOS_DEL_BORDE : {};
  const puesto = estado === 'bien' || estado === 'roto';
  const hayOtro = estado === 'nuevo' || (cual === 'archivos' && estado === 'fuera');
  const uno = [
    ...servicio(id, estado === 'nuevo' ? undefined : id, donde, cual, cual, NOMBRE, resto),
    ...bandera(id, estado === 'nuevo' ? undefined : id, enElMastil(donde), corre && puesto),
  ];
  const nuevo: Sitio = hayOtro ? donde : { ...donde, base: -3.2 };
  const otro = [
    ...servicio(`${id}-nuevo`, estado === 'nuevo' ? id : undefined, nuevo, cual, cual, NOMBRE, resto),
    ...bandera(`${id}-nuevo`, estado === 'nuevo' ? id : undefined, enElMastil(nuevo), corre && hayOtro),
  ];
  return [
    // El que falla se tumba en su caja. El núcleo lo saca del ordenador y pone otro en su sitio.
    ...(puesto
      ? estado === 'roto'
        ? tumbar(uno, pieDe(donde), [0, 0, 9])
        : uno
      : tumbar(uno, pieDe(donde), [-16, 0, 10], [0.4, -0.4, -12.6])),
    // Mientras no hace falta está debajo de la mesa, sin letrero.
    ...(hayOtro ? otro : otro.map((suyo) => ({ ...suyo, impresos: [], aparte: EN_SU_SITIO }))),
  ];
}

/** Dónde ha dejado el disco el bloque, y de quién es ese sitio. */
const COPIA_DEL_MICRO: Readonly<Record<Micro['copia'], readonly [string, V3 | null]>> = {
  no: ['micro-aparato', null],
  controlador: ['micro-disco', sobre(MICRO.controlador, 0, 0.1)],
  archivos: ['micro-archivos', sobre(MICRO.archivos, 0, 0.1)],
  // Por encima de todo, sin que lo toque el procesador.
  volando: ['micro-aparato', [ISLA_X.micro - 0.4, 6, -1.4]],
  ajena: ['micro-programa', enLaCasilla(FILAS.micro, 0, SOBRE_LA_PAGINA)],
  parada: ['micro-aparato', [enElDisco('micro', 1)[0], cara(placaDelDisco('micro')) + 0.35, -9.35]],
};

function micronucleo({ micro }: Estado): readonly Solido[] {
  const { va, corre, pared } = micro;
  const enCamino = MENSAJES.findIndex((id) => micro.sobres[id] === 'dentro');
  const lugar: Readonly<Record<Micro['va'], V3>> = {
    programa: enLaEsquina(MICRO.programa),
    archivos: enLaEsquina(MICRO.archivos),
    controlador: enLaEsquina(MICRO.controlador),
    paginador: enLaEsquina(MICRO.paginador),
    // Al otro lado del sobre que hay en ese momento.
    mensajes: sobre(MICRO.mensajes, enCamino <= 2 && micro.falta === 'no' ? 2.3 : -2.3, -0.7),
    nucleo: enElSuelo('micro', 1.6, 3.1),
    espacios: sobre(MICRO.espacios, 0.95, -0.5, 0.4),
    disco: sobre(placaDelDisco('micro'), 3.6, -1.5),
  };
  const nucleo: Sitio = { ...MICRO.mensajes, x: ISLA_X.micro, z: 0.3, ancho: 16, fondo: 3.7 };
  const codigo = delCodigo(MICRO.programa);
  const aDonde: Readonly<Record<Micro['apunta'], Tramo | null>> = {
    nada: null,
    cuarta: [codigo, alBordeDe(FILAS.micro, 3)],
    otro: [codigo, enLaPared(MICRO.programa)],
    // De la última línea a la primera, una y otra vez.
    vuelta: [codigo, sobre(MICRO.programa, 1.5, -2.75, 0.12)],
  };
  const [deLaCopia, enLaCopia] = COPIA_DEL_MICRO[micro.copia];
  return [
    isla('micro'),
    ...suelo('micro', 'micro-nucleo', { desde: -1.9, hasta: 4, lado: 5.6, seCorre: 3 }),
    ...paredes('paredes-del-nucleo-micro', 'micro-nucleo', nucleo, EN_EL_ORO, 0.9, {
      delante: 0.4,
      material: 'carton',
    }),
    ...(['programa', 'paginador', 'archivos', 'controlador'] as const).flatMap((cual) =>
      paredes(
        `paredes-de-${cual}-micro`,
        `micro-${cual === 'controlador' ? 'disco' : cual}`,
        MICRO[cual],
        ISLA.alto,
        1.5,
      ),
    ),
    ...servicio('micro-programa', 'micro-programa', MICRO.programa, 'programa', 'Tu programa', 1.15),
    ...bandera('micro-programa', 'micro-programa', enElMastil(MICRO.programa), corre === 'programa'),
    ...servicio('micro-paginador', 'micro-paginador', MICRO.paginador, 'memoria', 'paginador', 1.2),
    ...bandera('micro-paginador', 'micro-paginador', enElMastil(MICRO.paginador), corre === 'paginador'),
    ...servicioQueSeCae('micro-archivos', MICRO.archivos, micro.archivos, corre === 'archivos'),
    ...servicioQueSeCae('micro-disco', MICRO.controlador, micro.controlador, corre === 'controlador'),
    mancha(
      'mancha-micro',
      'micro-archivos',
      micro.archivos === 'roto'
        ? sobre(MICRO.archivos, 2.3, -0.7, 0.9)
        : [MICRO.archivos.x, 0.3, MICRO.archivos.z],
      micro.archivos === 'roto' ? 2 : 1,
      micro.archivos === 'roto' ? ENCIMA : EN_SU_SITIO,
    ),
    ...paginasDelMicro(micro),
    tarjeta('tarjeta-mensajes', 'micro-mensajes', MICRO.mensajes, 'mensajes', 1.4, { dz: 0.95 }),
    tarjeta('tarjeta-turnos', 'micro-hilos', MICRO.hilos, 'turnos', 1.45, { dz: 1 }),
    tarjeta('tarjeta-separacion', 'micro-espacios', MICRO.espacios, 'separación', 1, { dz: 1.1 }),
    ...turnos(micro),
    // El servidor de archivos, en pequeño, cuando espera dentro del núcleo.
    ...[0, 1, 2].map((i) => {
      const [x, y, z] = micro.espera ? sobre(MICRO.mensajes, 2.3, -1.25) : dentroDe(MICRO.archivos);
      return caja(
        `espera-carpeta-${String(i)}`,
        'micro-mensajes',
        [x, y, z + i * 0.24],
        [1.4, 0.5, 0.1],
        'papel',
        {
          tono: 0.3 - i * 0.15,
          luz: micro.espera ? 0.5 : 0,
          ...(micro.espera ? SUELTO : { aparte: JUNTO, turno: 0.5 }),
        },
      );
    }),
    ...sobres(micro),
    ...elDelFallo(micro),
    ...cuentas(micro),
    cartel(
      'micro-no',
      'micro-paginador',
      micro.negado,
      { en: enLaCasilla(FILAS.paginador, 1.5, 0.45), guardado: dentroDe(MICRO.paginador), ancho: 1.9 },
      'no',
    ),
    tapa('cerrado-micro', 'micro-programa', micro.cerrado, [MICRO.programa.x, 3.4, 7.6], [6.6, 3], 'cerrado'),
    // Delante del disco, para que tampoco él pueda escribir donde quiera.
    caja(
      'pared-de-los-aparatos',
      'micro-espacios',
      [placaDelDisco('micro').x, pared ? ISLA.alto : 0.1, -8.75],
      pared ? [9.6, 1.9, 0.3] : [2, 0.2, 0.2],
      'oro',
      { aparte: pared ? [0, 1.5, 0] : EN_SU_SITIO, turno: 0.7 },
    ),
    hiloQueSale(
      'micro-apunta',
      'micro-programa',
      aDonde[micro.apunta],
      codigo,
      micro.apunta === 'vuelta' ? 1 : 0.5,
    ),
    hilo(
      'micro-ordena',
      'micro-disco',
      [sobre(MICRO.controlador, 0.6, -2.3), sobre(placaDelDisco('micro'), 1.4, 2.2)],
      1.2,
      micro.orden,
    ),
    ...disco('micro', { bloque: 1, leyendo: micro.leyendo, numeros: micro.pedido ? [1] : [] }),
    copiaDelBloque('micro', deLaCopia, 1, enLaCopia),
    trozo(
      'micro',
      'micro-programa',
      dentroDe(MICRO.archivos),
      micro.trozo ? enLaCasilla(FILAS.micro, LEIDO, SOBRE_LA_PAGINA) : null,
    ),
    ...peticion('micro', lugar[va], va === 'mensajes' || va === 'nucleo' || va === 'espacios'),
  ];
}

/* ---- El exonúcleo ---- */

/** El bloque en el que se guarda lo que había en la página que se devuelve. */
const DONDE_SE_GUARDA = 14;
/** Las filas de la lista: dos de bloques, en el mismo orden que en el disco, y una de páginas. */
const RENGLONES = { bloques: [-2.35, -1.2], paginas: 0.45 } as const;
const enLaLista = (i: number, dx = 0, dy = 0, dz = 0): V3 => {
  const [suyo, fila] = enLaCuadricula(i);
  return sobre(EXO.duenos, suyo + dx, RENGLONES.bloques[fila === 0 ? 0 : 1] + dz, dy);
};

/** De quién es cada una de las cinco páginas: tuya, del otro o de nadie. */
const duenosDeLasPaginas = ({ segunda, quinta }: Exo) =>
  [
    't',
    { tuya: 't', elegida: 't', libre: '-', 'del-otro': 'o' }[segunda],
    't',
    'o',
    quinta === 'libre' ? '-' : 't',
  ] as const;

function laLista(exo: Exo): readonly Solido[] {
  const { bloque, hilos, numeros, permiso, septimo } = exo;
  const reparto = septimo ? conDueno(7, 't') : REPARTO;
  // Lo que no es de nadie está hundido. La casilla que se mira sobresale de las demás.
  const deAlto = (dueno: string): number => (dueno === '-' ? 0.1 : 0.3);
  const mirada = (i: number): boolean => i === bloque && hilos.includes('mira');
  return [
    tarjeta('tarjeta-duenos', 'exo-duenos', EXO.duenos, 'dueños', NOMBRE, { dx: 0.35 }),
    ...Array.from(reparto, (dueno, i): Solido =>
      caja(
        `dueno-${String(i)}`,
        'exo-duenos',
        enLaLista(i),
        [0.92, mirada(i) ? 0.8 : deAlto(dueno), 1],
        colorDe(dueno),
        {
          tono: 0.2,
          ...SUELTO,
          // El 3 se aparta cuando le tapan media casilla.
          impresos: numeros.includes(i)
            ? [letra(String(i), 0.7, [i === 3 && permiso ? 0.23 : 0, 0], tintaSobre(dueno))]
            : [],
        },
      ),
    ),
    // La casilla del 3, a medias: es del otro, y ahora también puedes leerla tú.
    caja(
      'dueno-3-tambien',
      'exo-duenos',
      enLaLista(3, permiso ? -0.24 : 0),
      permiso ? [0.46, mirada(3) ? 0.85 : 0.35, 1.05] : [0.4, 0.2, 0.5],
      'papel',
      { tono: 0.2, ...SUELTO },
    ),
    caja(
      'fila-de-paginas',
      'exo-duenos',
      sobre(EXO.duenos, -1.62, RENGLONES.paginas),
      [5.7, 0.1, 1.3],
      'carton',
      { tono: -0.25, ...SUELTO },
    ),
    ...duenosDeLasPaginas(exo).map((dueno, i): Solido =>
      caja(
        `dueno-de-la-pagina-${String(i + 1)}`,
        'exo-duenos',
        sobre(EXO.duenos, enLaCuadricula(i)[0], RENGLONES.paginas, 0.1),
        [0.92, deAlto(dueno), 1],
        colorDe(dueno),
        { tono: 0.2, ...SUELTO, impresos: [letra(String(i + 1), 0.7, [0, 0], tintaSobre(dueno))] },
      ),
    ),
  ];
}
const conDueno = (cual: number, dueno: string): string =>
  REPARTO.slice(0, cual) + dueno + REPARTO.slice(cual + 1);

/** Aquí también el color dice de quién es cada página, para encontrarla en la lista del núcleo de un vistazo. */
function paginasDelExo(exo: Exo): readonly Solido[] {
  const { segunda, quinta, guardada } = exo;
  const [primera, deLaSegunda, tercera, cuarta, deLaQuinta] = duenosDeLasPaginas(exo);
  const laSegunda: Readonly<Record<Exo['segunda'], readonly [Pieza, V3]>> = {
    tuya: ['exo-programa', enLaCasilla(FILAS.exo, 1)],
    elegida: ['exo-memoria', enLaCasilla(FILAS.exo, 1, 0.5)],
    libre: ['exo-nucleo', enElSuelo('exo', -3.9, 1.95)],
    'del-otro': [undefined, enLaCasilla(FILAS['el-otro-del-exo'], 1)],
  };
  const [suya, en] = laSegunda[segunda];
  return [
    casillas('casillas-exo', 'exo-programa', FILAS.exo),
    casillas('casillas-del-otro-exo', undefined, FILAS['el-otro-del-exo']),
    paginaDe(primera, 'exo-pagina-1', 'exo-programa', enLaCasilla(FILAS.exo, 0), '1'),
    paginaDe(deLaSegunda, 'exo-pagina-2', suya, en, '2'),
    caja(
      'exo-guardada',
      guardada ? 'exo-aparato' : suya,
      guardada ? enElDisco('exo', DONDE_SE_GUARDA, 0.34) : [en[0], en[1] + 0.03, en[2]],
      guardada ? [0.86, 0.18, 0.86] : [0.6, 0.18, 0.6],
      'papel',
      guardada
        ? { luz: 0.6, ...SUELTO, impresos: [letra(String(DONDE_SE_GUARDA), 0.7, [0, 0])] }
        : { aparte: JUNTO, turno: 0.5 },
    ),
    paginaDe(tercera, 'exo-pagina-3', 'exo-programa', enLaCasilla(FILAS.exo, 2), '3'),
    paginaDe(cuarta, 'exo-pagina-4', undefined, enLaCasilla(FILAS['el-otro-del-exo'], 0), '4'),
    paginaDe(
      deLaQuinta,
      'exo-pagina-5',
      quinta === 'puesta' ? 'exo-programa' : 'exo-nucleo',
      quinta === 'puesta' ? enLaCasilla(FILAS.exo, 3) : enElSuelo('exo', -1.9, 1.95),
      '5',
    ),
  ];
}

/** Las dos bibliotecas, la tuya y la del otro. Cada programa lleva dentro su propio sistema operativo. */
function bibliotecas({ averia }: Exo): readonly Solido[] {
  const { archivos, memoria } = EXO;
  const tuya: Sitio = {
    ...EXO.programa,
    z: 6.55,
    ancho: 9.8,
    fondo: 5.3,
    base: 1.1,
    alto: 0.2,
  };
  const laDelOtro: Sitio = { ...EXO.otro, z: 6.55, ancho: 3.8, fondo: 5.3, base: 1.1, alto: 0.2 };
  const losArchivos = servicio('exo-archivos', 'exo-archivos', archivos, 'archivos', 'archivos', 1.05);
  return [
    ...(
      [
        ['tuya', 'exo-biblioteca', tuya, 'biblioteca'],
        ['del-otro', undefined, laDelOtro, ''],
      ] as const
    ).flatMap(([id, pieza, donde, texto]): readonly Solido[] => [
      ...paredes(`paredes-de-la-biblioteca-${id}`, pieza, donde, 1.1, 0.7, {
        delante: 0.35,
        material: 'carton',
      }),
      caja(
        `suelo-de-la-biblioteca-${id}`,
        pieza,
        [donde.x, donde.base, donde.z],
        [donde.ancho, 0.3, donde.fondo],
        'papel',
        {
          tono: -0.1,
          aparte: JUNTO,
          turno: 0.55,
          impresos: texto === '' ? [] : [letra(texto, 1.4, [0, 1.8])],
        },
      ),
    ]),
    ...(averia >= 1 ? tumbar(losArchivos, pieDe(archivos), [0, 0, 10]) : losArchivos),
    ...servicio('exo-memoria', 'exo-memoria', memoria, 'memoria', 'memoria', 1.05),
    ...dibujo('archivos', 'otro-archivos', undefined, [laDelOtro.x, 1.4, 5]),
    ...dibujo('memoria', 'otro-memoria', undefined, [laDelOtro.x, 1.4, 7.7]),
    mancha(
      'mancha-exo',
      'exo-archivos',
      averia >= 1 ? sobre(memoria, -1.4, -0.65, 0.05) : [archivos.x, 1.2, archivos.z],
      averia >= 1 ? 1.8 : 1,
      averia >= 1 ? ENCIMA : JUNTO,
    ),
    tapa('cerrado-exo', 'exo-programa', averia >= 2, [EXO.programa.x, 3.7, 7.4], [9.6, 3.2], 'cerrado'),
  ];
}

/** La barrera es alta: al separarse las piezas sube lo justo y se adelanta, para no tapar «retirar». */
const BAJA = { aparte: [0, 3.3, 0.6], turno: 0.25 } as const;

/** Lo que hace el núcleo del exonúcleo: comprobar con una barrera y retirar con un gancho. */
function vigilancia(exo: Exo): readonly Solido[] {
  const { comprobar, retirar } = EXO;
  return [
    tarjeta('tarjeta-comprobar', 'exo-comprobar', comprobar, 'comprobar', 1.45, { dz: 0.8 }),
    tarjeta('tarjeta-retirar', 'exo-retirar', retirar, 'retirar', 1.5, { dz: 0.45 }),
    // La barrera se levanta si quien pide tiene derecho.
    cilindro(
      'poste-de-la-barrera',
      'exo-comprobar',
      sobre(comprobar, -2.4, -0.7),
      [0.5, 1.3, 0.5],
      'laca',
      BAJA,
    ),
    ...tumbar(
      [caja('barrera', 'exo-comprobar', sobre(comprobar, 0, -0.7, 0.9), [4.4, 0.3, 0.3], 'cobre', BAJA)],
      sobre(comprobar, -2.2, -0.7, 1),
      [0, 0, exo.levantada ? 84 : 0],
    ),
    cartel(
      'exo-no',
      'exo-comprobar',
      exo.negado,
      { en: sobre(comprobar, -0.2, -0.15, 1.22), guardado: dentroDe(comprobar), ancho: 1.9 },
      'no',
    ),
    caja('gancho', 'exo-retirar', sobre(retirar, -1.55, -1), [2.4, 0.3, 0.5], 'cobre', SUELTO),
    caja('punta-del-gancho', 'exo-retirar', sobre(retirar, -0.2, -0.75), [0.5, 0.3, 1], 'cobre', SUELTO),
    cartel(
      'exo-plazo',
      'exo-retirar',
      exo.plazo,
      { en: sobre(retirar, 1.65, -0.7, 0.05), guardado: dentroDe(retirar), ancho: 2.8 },
      '50 µs',
    ),
    cartel(
      'exo-nota',
      'exo-memoria',
      exo.nota,
      {
        en: sobre(EXO.memoria, 0, -0.5, 1.1),
        guardado: dentroDe(EXO.memoria),
        ancho: 4.5,
        cuerpo: 0.85,
      },
      'falta la 2',
    ),
  ];
}

function hilosDelExo({ hilos, bloque, apunta, apuntaElOtro }: Exo): readonly Solido[] {
  const { archivos, memoria, comprobar, retirar, programa, otro } = EXO;
  const [dx] = enLaCuadricula(bloque);
  const linea = sobre(programa, 3.6, 1.65, 0.12);
  const delOtro = sobre(otro, -1.1, 2.1, 0.1);
  const devuelve: Tramo = [enElSuelo('exo', 1.15, 1.3), sobre(memoria, 1.6, -1.6)];
  const pideLa5: Tramo = [sobre(memoria, -1.45, -1.6), [ISLA_X.exo - 1.9, EN_EL_ORO + 0.25, 1.7]];
  return [
    hilo(
      'exo-pide',
      'exo-archivos',
      [sobre(archivos, -1.8, -1.6), sobre(comprobar, -2.8, 1.3)],
      0.8,
      hilos.includes('pide'),
    ),
    hilo(
      'exo-mira',
      'exo-comprobar',
      // Sale por detrás y llega por delante de su casilla: así no cruza ningún número.
      [sobre(comprobar, 3, -1.35), enLaLista(bloque, 0, 0.2, 0.55)],
      0.7,
      hilos.includes('mira'),
    ),
    hilo(
      'exo-lee',
      'exo-duenos',
      [sobre(EXO.duenos, dx, -2.95), sobre(placaDelDisco('exo'), dx, 0.8)],
      1.4,
      hilos.includes('lee'),
    ),
    hilo(
      'exo-pide-que-devuelva',
      'exo-retirar',
      // Baja por entre las dos columnas, sin cruzar los números de la lista.
      [sobre(retirar, 2.8, 0.25), sobre(memoria, -0.75, -1.6)],
      1,
      hilos.includes('reclama'),
    ),
    hiloQueSale('exo-devuelve', 'exo-nucleo', hilos.includes('devuelve') ? devuelve : null, devuelve[0], 0.6),
    hiloQueSale(
      'exo-pide-pagina',
      'exo-memoria',
      hilos.includes('pide-pagina') ? pideLa5 : null,
      pideLa5[0],
      0.6,
    ),
    hiloQueSale(
      'exo-apunta',
      'exo-programa',
      apunta ? [linea, alBordeDe(FILAS.exo, 3)] : null,
      linea,
      0.4,
    ),
    hiloQueSale(
      'exo-apunta-el-otro',
      undefined,
      apuntaElOtro ? [delOtro, alBordeDe(FILAS['el-otro-del-exo'], 1)] : null,
      delOtro,
      1.7,
    ),
  ];
}

function exonucleo({ exo }: Estado): readonly Solido[] {
  const { va, corre } = exo;
  const { programa, otro, archivos, memoria, comprobar, retirar, duenos } = EXO;
  const lugar: Readonly<Record<Exo['va'], V3>> = {
    programa: sobre(programa, 4.4, 3.2),
    archivos: enLaEsquina(archivos),
    // Si hay una nota encima, se aparta para que se lea.
    memoria: exo.nota ? sobre(memoria, -1.9, -1.3) : sobre(memoria, 0, -0.55, 0.5),
    nucleo: enElSuelo('exo', 0.5, 1.95),
    comprobar: sobre(comprobar, 2.7, -0.7),
    duenos: sobre(duenos, 3.7, 2.1),
    retirar: sobre(retirar, 2.2, -0.7),
    disco: sobre(placaDelDisco('exo'), 3.6, -1.5),
  };
  return [
    isla('exo'),
    // A un lado, para que no lo cruce el hilo con el que se pide que se devuelva algo.
    ...suelo('exo', 'exo-nucleo', { desde: -6.2, hasta: 2.7, lado: 4, seCorre: 3 }),
    ...paredes(
      'paredes-del-nucleo-exo',
      'exo-nucleo',
      { ...comprobar, x: ISLA_X.exo, z: -2.5, ancho: 16, fondo: 6.8 },
      EN_EL_ORO,
      0.9,
      { delante: 0.4, material: 'carton' },
    ),
    ...paredes('paredes-del-programa-exo', 'exo-programa', programa, ISLA.alto, 1.3, { delante: 0.6 }),
    ...paredes('paredes-del-otro-exo', undefined, otro, ISLA.alto, 1.3, { delante: 0.6 }),
    tarjeta('tarjeta-exo-programa', 'exo-programa', programa, 'Tu programa', 1.2, { dz: 3.45 }),
    tarjeta('tarjeta-exo-otro', undefined, otro, 'otro', 1.2, { dz: 3.45 }),
    ...bandera('exo-programa', 'exo-programa', sobre(programa, -5.1, 2.1), corre === 'tuyo'),
    ...bandera('exo-otro', undefined, sobre(otro, -1.95, 2.1), corre === 'otro'),
    ...[1.7, 1.2, 1.5].map((largo, i) =>
      caja(
        `exo-programa-linea-${String(i)}`,
        'exo-programa',
        sobre(programa, 4 - (1.7 - largo) / 2, 1.65 + i * 0.45),
        [largo, 0.14, 0.24],
        'laca',
        SUELTO,
      ),
    ),
    ...paginasDelExo(exo),
    ...bibliotecas(exo),
    ...vigilancia(exo),
    ...laLista(exo),
    ...disco('exo', {
      bloque: exo.bloque,
      leyendo: exo.leyendo,
      // Con lo guardado encima, el número se lee en ello.
      numeros: exo.numeros.filter((i) => !(exo.guardada && i === DONDE_SE_GUARDA)),
      reparto: exo.septimo ? conDueno(7, 't') : REPARTO,
    }),
    copiaDelBloque('exo', 'exo-archivos', exo.bloque, exo.copia ? sobre(archivos, 0, -0.55, 1.5) : null),
    trozo(
      'exo',
      'exo-programa',
      dentroDe(archivos),
      exo.trozo ? enLaCasilla(FILAS.exo, LEIDO, SOBRE_LA_PAGINA) : null,
    ),
    ...hilosDelExo(exo),
    ...peticion(
      'exo',
      lugar[va],
      va === 'nucleo' || va === 'comprobar' || va === 'duenos' || va === 'retirar',
    ),
  ];
}

/* ---- El conjunto ---- */

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}

/**
 * Lo que no se enciende aunque se hable de su pieza: lo que se ha roto o se ha cerrado, los huecos vacíos y las casillas
 * y las páginas que dicen con su color de quién es cada cosa.
 */
const APAGADOS = /^(?:mancha|parado|cerrado|casillas|dueno-|exo-bloque-|exo-pagina-)/;
/** Los hilos por los que se pide algo. Se encienden cuando se pide, y no por hablar de quien los usa. */
const DE_PEDIR =
  /^(?:mono-(?:entra|mira|llama|ordena)|micro-ordena|exo-(?:pide|mira|lee|pide-que-devuelva))$/;

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (uno: Solido): Solido => {
    const siempreIgual = APAGADOS.test(uno.id) || DE_PEDIR.test(uno.id);
    const suya = uno.pieza === undefined || siempreIgual ? undefined : luz.get(uno.pieza);
    return suya === undefined ? uno : { ...uno, luz: Math.max(suya, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 0], distancia: 118, grados: -12, altura: 50 },
    solidos: [...monolitico(estado), ...micronucleo(estado), ...exonucleo(estado)].map(conLuz),
  };
}
