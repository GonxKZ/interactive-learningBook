/**
 * Las piezas de la mesa `lab02/cache`: todo lo que se dibuja y se puede señalar.
 *
 * Con un solo programa cuelgan de la mesa; con varios, cada uno tiene las suyas dentro de `carril-1`,
 * `carril-2`… Una copia de una línea se llama igual mientras esté en su nivel, ocupe la vía que ocupe.
 *
 *   programa/linea-3               una línea del código
 *   nucleo                         los registros
 *   direccion/etiqueta             los tres trozos de la dirección
 *   nivel-1/conjunto-0/via-1       un hueco
 *   nivel-1/copia-2/dato-19        la copia de la línea 2 y uno de sus datos
 *   memoria/linea-2/dato-19        lo mismo, en la memoria
 *   gemela/linea-2                 la caché sin conjuntos con la que se clasifican los fallos
 *   camino                         lo que ha salido de un sitio y no ha llegado a otro
 *   nivel-1/escritura-2            una escritura que baja mientras su línea se queda en el nivel 1
 *   dato-pedido                    el dato que sube al núcleo
 *
 * Una línea de camino ya se llama como se llamará donde va, y si baja conserva el nombre que tenía: solo
 * cambia su `padre`. Así el dibujo puede moverla de un sitio a otro sin que desaparezca y vuelva a salir.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bitsDe, conjuntosDe, lineasDe, partirDireccion, proximaVia, ubicar } from '../comun/cache.ts';
import type { Conjunto, Nivel } from '../comun/cache.ts';
import { contar, enBinario, enumerar, hexadecimal } from '../comun/palabras.ts';
import { recordarPiezas } from '../comun/piezas.ts';
import { copiaDe, datosPorLinea } from './datos.ts';
import type { Viaje } from './datos.ts';
import { prepararPrograma } from './programas.ts';
import type { ProgramaPreparado } from './programas.ts';
import { DREPPER } from './publicado.ts';
import {
  NOMBRE_DE_MARCA,
  cifrasDe,
  codigo,
  datosDeLaLinea,
  nombreDelDato,
  nombreDelSitio,
  valorLegible,
} from './textos.ts';
import type { CarrilConfigurado, EstadoDeCarril, EstadoDeMesa, Peticion } from './tipos.ts';

/** Con más datos que estos, entre todos los programas, las líneas se enseñan enteras y sin abrir. */
const DATOS_QUE_SE_ABREN = 64;
/** Con más conjuntos que estos, solo se enseñan los que tienen algo dentro. */
const CONJUNTOS_QUE_SE_ENSENAN = 16;

/** Un carril con lo que hace falta para hablar de él. */
interface Vista {
  /** «carril-1/», o nada si solo hay uno. */
  readonly prefijo: string;
  readonly padre: IdPieza | null;
  readonly configurado: CarrilConfigurado;
  readonly carril: EstadoDeCarril;
  readonly preparado: ProgramaPreparado;
  readonly latencias: readonly number[];
  readonly gemela: boolean;
  /** Si los datos de una línea se pueden señalar uno a uno. */
  readonly seAbren: boolean;
}

function mirar({ configuracion, carriles }: EstadoDeMesa): readonly Vista[] {
  const datos = configuracion.carriles.reduce(
    (total, { programa }) => total + prepararPrograma(programa).celdas.length,
    0,
  );
  return configuracion.carriles.flatMap((configurado, indice) => {
    const carril = carriles[indice];
    if (carril === undefined) return [];
    const nombre = `carril-${indice + 1}`;
    const varios = configuracion.carriles.length > 1;
    return [
      {
        prefijo: varios ? `${nombre}/` : '',
        padre: varios ? nombre : null,
        configurado,
        carril,
        preparado: prepararPrograma(configurado.programa),
        latencias: configuracion.latencias,
        gemela: configuracion.gemela,
        seAbren: datos <= DATOS_QUE_SE_ABREN,
      },
    ];
  });
}

const yaMiradas = new WeakMap<EstadoDeMesa, readonly Vista[]>();

/** Cada pieza se examina por separado, y todas necesitan esto: se prepara una vez por estado. */
function vistas(estado: EstadoDeMesa): readonly Vista[] {
  const conocidas = yaMiradas.get(estado) ?? mirar(estado);
  yaMiradas.set(estado, conocidas);
  return conocidas;
}

const peticionVisible = ({ enCurso, ultimo }: EstadoDeCarril): Peticion | null =>
  enCurso?.peticion ?? ultimo?.peticion ?? null;

const primerNivel = ({ configurado }: Vista): Nivel => configurado.cache.niveles[0];

const datosDe = (vista: Vista, linea: number): readonly number[] =>
  datosPorLinea(vista.preparado, primerNivel(vista).bytesPorLinea).get(linea) ?? [];

const lineasConDatos = (vista: Vista): readonly number[] => [
  ...datosPorLinea(vista.preparado, primerNivel(vista).bytesPorLinea).keys(),
];

/** Los valores de los datos de una línea, en orden de dirección. */
function valoresLegibles(vista: Vista, linea: number, valores: readonly (number | null)[]): string {
  const celdas = datosDe(vista, linea);
  if (celdas.length === 0) return 'sin datos del programa';
  return celdas
    .flatMap((celda, posicion) => {
      const valor = valores[posicion] ?? null;
      return valor === null ? [] : [valorLegible(vista.configurado, celda, valor)];
    })
    .join(' · ');
}

const enLaMemoria = ({ carril }: Vista, celda: number): number => carril.datos.memoria[celda] ?? 0;

function raices(vista: Vista): readonly IdPieza[] {
  const { prefijo, configurado, carril, gemela } = vista;
  return [
    `${prefijo}programa`,
    `${prefijo}nucleo`,
    ...(peticionVisible(carril) === null ? [] : [`${prefijo}direccion`]),
    ...configurado.cache.niveles.map((_, nivel) => `${prefijo}nivel-${nivel + 1}`),
    ...(gemela ? [`${prefijo}gemela`] : []),
    ...(carril.datos.viajes.length === 0 ? [] : [`${prefijo}camino`]),
    `${prefijo}memoria`,
  ];
}

// ---------------------------------------------------------------------------------------------------
// El programa, el núcleo y la dirección

function elPrograma(vista: Vista, resto: string): PiezaViva | null {
  const { prefijo, padre, carril, preparado } = vista;
  const { codigo: lineas, pasos } = preparado;
  const actual = pasos[Math.max(0, carril.empezados - 1)];
  const id = `${prefijo}programa`;
  if (resto === '') {
    return {
      id,
      padre,
      nombre: 'Programa',
      valor: `${numeroEscrito(carril.empezados)} de ${contar(pasos.length, 'acceso')}`,
      explicacion:
        'El código que se ejecuta. Solo cuentan los accesos a sus datos: los contadores de los bucles están en registros y no pasan por la caché.',
      partes: lineas.map((_, linea) => `${id}/linea-${linea + 1}`),
      relaciones: [
        {
          tipo: 'controla',
          hacia: `${prefijo}nucleo`,
          explicacion: 'El núcleo hace lo que dice el código, en orden.',
        },
      ],
    };
  }
  const numeroDeLinea = Number(/^linea-(\d+)$/u.exec(resto)?.[1] ?? 0);
  const linea = lineas[numeroDeLinea - 1];
  if (linea === undefined) return null;
  const esta = carril.empezados > 0 && actual?.linea === numeroDeLinea - 1;
  return {
    id: `${id}/${resto}`,
    padre: id,
    nombre: `Línea ${numeroDeLinea} del programa`,
    valor: `${codigo(linea.texto.trim())}${esta ? ' (aquí va)' : ''}`,
    explicacion: linea.explicacion,
    partes: [],
    relaciones: [],
  };
}

const VALOR_DEL_NUCLEO: Readonly<
  Record<ProgramaPreparado['resultado'], (vista: Vista) => { valor: string; explicacion: string }>
> = {
  suma: ({ carril }) => ({
    valor: `suma = ${numeroEscrito(carril.suma)}`,
    explicacion:
      'Lee los datos y los va sumando en un registro, que está dentro del núcleo y no gasta accesos.',
  }),
  x: ({ carril }) => ({
    valor: `x = ${numeroEscrito(carril.guardado)}`,
    explicacion: 'Guarda en un registro el último dato que ha leído.',
  }),
  p: ({ configurado, carril }) => ({
    valor: `p = ${hexadecimal(carril.guardado, cifrasDe(configurado))}`,
    explicacion:
      'Guarda en un registro la dirección del nodo siguiente. Hasta que no la lee no puede pedir otra cosa.',
  }),
  'el dato': ({ carril }) => ({
    valor: `dato leído: ${numeroEscrito(carril.guardado)}`,
    explicacion: 'Lee un dato de una matriz y lo escribe en la otra.',
  }),
};

function elNucleo(vista: Vista): PiezaViva {
  const { prefijo, padre, configurado, carril, preparado } = vista;
  const { niveles } = configurado.cache;
  // Con otra caché detrás, un fallo en la primera puede no llegar a la memoria.
  const enLaPrimera = niveles.length === 1 ? '' : ` en la ${niveles[0].nombre}`;
  const { valor, explicacion } = VALOR_DEL_NUCLEO[preparado.resultado](vista);
  return {
    id: `${prefijo}nucleo`,
    padre,
    nombre: 'Núcleo',
    valor,
    explicacion,
    cifras: [
      { nombre: 'Tiempo esperando datos', valor: contar(carril.ciclos, 'ciclo'), categoria: 'ilustracion' },
      {
        nombre: `Aciertos${enLaPrimera}`,
        valor: numeroEscrito(carril.marcas.filter((marca) => marca === 'acierto').length),
        categoria: 'ilustracion',
      },
      {
        nombre: `Fallos${enLaPrimera}`,
        valor: numeroEscrito(carril.marcas.filter((marca) => marca !== 'acierto').length),
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: [
      ...(carril.enCurso === null
        ? []
        : [
            {
              tipo: 'espera',
              hacia: `${prefijo}nivel-1`,
              explicacion: 'Ha pedido un dato y no sigue hasta que lo tenga.',
            } satisfies RelacionViva,
          ]),
    ],
  };
}

function laDireccion(vista: Vista, resto: string): PiezaViva | null {
  const { prefijo, padre, configurado, carril } = vista;
  const peticion = peticionVisible(carril);
  if (peticion === null) return null;
  const { direccion, celda } = peticion;
  const nivel = primerNivel(vista);
  const { indice, desplazamiento: bitsDelByte } = bitsDe(nivel);
  const partida = partirDireccion(nivel, direccion);
  const cifras = cifrasDe(configurado);
  const bitsDeEtiqueta = Math.max(1, cifras * 4 - indice - bitsDelByte);
  const id = `${prefijo}direccion`;
  const dato = nombreDelDato(configurado, celda, direccion);
  const conjunto = `${prefijo}nivel-1/conjunto-${partida.conjunto}`;
  switch (resto) {
    case '':
      return {
        id,
        padre,
        nombre: 'Dirección',
        valor: hexadecimal(direccion, cifras),
        explicacion: `Es donde está ${dato}. La caché la parte por sus bits, sin hacer ninguna cuenta: los de la derecha dicen qué byte de la línea es${
          indice > 0 ? ', los de en medio en qué conjunto buscar' : ''
        } y los de la izquierda qué línea es.`,
        partes: [`${id}/etiqueta`, ...(indice > 0 ? [`${id}/conjunto`] : []), `${id}/desplazamiento`],
        relaciones:
          datosDe(vista, partida.linea).length === 0
            ? []
            : [
                {
                  tipo: 'apunta',
                  hacia: `${prefijo}memoria/linea-${partida.linea}`,
                  explicacion: `Cae en la línea ${partida.linea}, a ${contar(partida.desplazamiento, 'byte')} de su principio.`,
                },
              ],
      };
    case 'etiqueta':
      return {
        id: `${id}/etiqueta`,
        padre: id,
        nombre: 'Etiqueta',
        ingles: 'tag',
        valor: enBinario(partida.etiqueta, bitsDeEtiqueta),
        explicacion: `Es la ${partida.etiqueta}. En un mismo ${indice > 0 ? 'conjunto' : 'nivel'} caben líneas distintas, y esto es lo que se guarda junto a cada una para saber cuál es.`,
        partes: [],
        relaciones: [],
      };
    case 'conjunto':
      return indice === 0
        ? null
        : {
            id: `${id}/conjunto`,
            padre: id,
            nombre: 'Conjunto',
            ingles: 'index',
            valor: enBinario(partida.conjunto, indice),
            explicacion: `Es el ${partida.conjunto}. Con ${indice === 1 ? 'este bit' : `estos ${indice} bits`} se elige uno de los ${numeroEscrito(conjuntosDe(nivel))} conjuntos, y solo se busca en él.`,
            partes: [],
            relaciones: [
              {
                tipo: 'controla',
                hacia: conjunto,
                explicacion: 'Elige el conjunto en el que se busca la línea.',
              },
            ],
          };
    case 'desplazamiento':
      return {
        id: `${id}/desplazamiento`,
        padre: id,
        nombre: 'Desplazamiento',
        ingles: 'offset',
        valor: enBinario(partida.desplazamiento, bitsDelByte),
        explicacion: `Es el ${partida.desplazamiento}: el dato empieza ${contar(partida.desplazamiento, 'byte')} después del principio de la línea. No hace falta para saber si la línea está.`,
        partes: [],
        relaciones: [],
      };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------------
// Los niveles

/** Los conjuntos que se dibujan: todos si son pocos y, si no, los que guardan algo o se están mirando. */
function conjuntosALaVista(vista: Vista, nivel: number): readonly number[] {
  const conjuntos = vista.carril.cache.niveles[nivel]?.conjuntos ?? [];
  const indices = conjuntos.map((_, indice) => indice);
  if (indices.length <= CONJUNTOS_QUE_SE_ENSENAN) return indices;
  const peticion = peticionVisible(vista.carril);
  const geometria = vista.configurado.cache.niveles[nivel];
  const mirado =
    peticion === null || geometria === undefined
      ? null
      : partirDireccion(geometria, peticion.direccion).conjunto;
  return indices.filter(
    (indice) => indice === mirado || conjuntos[indice]?.vias.some((via) => via !== null) === true,
  );
}

const ocupadas = (conjunto: Conjunto | undefined): number =>
  conjunto?.vias.filter((via) => via !== null).length ?? 0;

const lineaDe = (nivel: Nivel, conjunto: number, etiqueta: number): number =>
  etiqueta * conjuntosDe(nivel) + conjunto;

const POLITICA: Readonly<Record<Nivel['reemplazo'], string>> = {
  lru: 'Si está lleno, sale la línea que lleva más tiempo sin usarse.',
  fifo: 'Si está lleno, sale la línea que llegó antes.',
  arbol: 'Si está lleno, unos bits en árbol señalan una línea que hace tiempo que no se usa.',
  azar: 'Si está lleno, la línea que sale se elige por sorteo.',
};

/** Lo que se tarda en contestar. Si no es un número publicado, se dice que es de ejemplo. */
function loQueTarda(ciclos: number, publicado: number | undefined): Cifra {
  const cifra = { nombre: 'Lo que tarda en contestar', valor: contar(ciclos, 'ciclo') };
  return ciclos === publicado
    ? { ...cifra, categoria: 'observacion', matiz: 'En un Pentium M, según Intel' }
    : { ...cifra, categoria: 'ilustracion', matiz: 'De ejemplo' };
}

const esExclusivo = ({ configurado }: Vista, indice: number): boolean => {
  const nivel = configurado.cache.niveles[indice];
  return nivel !== undefined && 'inclusion' in nivel && nivel.inclusion === 'exclusiva';
};

/** El nivel que recibe lo que entrega el que tiene debajo. Uno exclusivo solo guarda lo que echa el de encima. */
function quienRecibe(vista: Vista, debajo: number): number {
  let indice = debajo - 1;
  while (indice > 0 && esExclusivo(vista, indice)) indice -= 1;
  return indice;
}

const PUBLICADO_DE_CADA_NIVEL: readonly number[] = [DREPPER.latencias.l1, DREPPER.latencias.l2];

function elNivel(vista: Vista, indice: number): PiezaViva | null {
  const { prefijo, padre, configurado, carril, latencias } = vista;
  const nivel = configurado.cache.niveles[indice];
  const estado = carril.cache.niveles[indice];
  if (nivel === undefined || estado === undefined) return null;
  const id = `${prefijo}nivel-${indice + 1}`;
  const conjuntos = conjuntosDe(nivel);
  const dentro = estado.conjuntos.reduce((total, conjunto) => total + ocupadas(conjunto), 0);
  const { consultas, fallos } = estado.cuentas;
  const guarda = esExclusivo(vista, indice)
    ? `Guarda las líneas que echa ${nombreDelSitio(configurado, indice - 1)}. Si una vuelve a hacer falta, la entrega y se queda sin ella.`
    : 'Guarda copias de las líneas que se han usado hace poco.';
  const reparto =
    conjuntos === 1
      ? 'Una línea puede ir a cualquier vía.'
      : `Están repartidas en ${numeroEscrito(conjuntos)} conjuntos de ${contar(nivel.vias, 'vía')}, y cada línea de la memoria solo puede ir a uno.`;
  const cifras: Cifra[] = [
    { nombre: 'Consultas', valor: numeroEscrito(consultas), categoria: 'ilustracion' },
    { nombre: 'Fallos', valor: numeroEscrito(fallos), categoria: 'ilustracion' },
    loQueTarda(latencias[indice] ?? 0, PUBLICADO_DE_CADA_NIVEL[indice]),
  ];
  return {
    id,
    padre,
    nombre: nivel.nombre,
    valor: `${numeroEscrito(dentro)} de ${contar(lineasDe(nivel), 'línea')}`,
    explicacion: `${guarda} ${reparto}`,
    cifras,
    partes: conjuntosALaVista(vista, indice).map((conjunto) => `${id}/conjunto-${conjunto}`),
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: indice === 0 ? `${prefijo}nucleo` : `${prefijo}nivel-${quienRecibe(vista, indice) + 1}`,
        explicacion:
          indice === 0
            ? `Entrega el dato en ${contar(latencias[0] ?? 0, 'ciclo')} si lo tiene.`
            : `Entrega la línea en ${contar(latencias[indice] ?? 0, 'ciclo')} si la tiene.`,
      },
    ],
  };
}

function elConjunto(vista: Vista, indice: number, conjunto: number): PiezaViva | null {
  const { prefijo, configurado, carril } = vista;
  const nivel = configurado.cache.niveles[indice];
  const estado = carril.cache.niveles[indice]?.conjuntos[conjunto];
  if (nivel === undefined || estado === undefined || !conjuntosALaVista(vista, indice).includes(conjunto))
    return null;
  const padre = `${prefijo}nivel-${indice + 1}`;
  const id = `${padre}/conjunto-${conjunto}`;
  const total = conjuntosDe(nivel);
  return {
    id,
    padre,
    nombre: total === 1 ? 'Todas las vías' : `Conjunto ${conjunto}`,
    valor: `${ocupadas(estado)} de ${contar(nivel.vias, 'vía')}`,
    explicacion: `${
      total === 1
        ? 'No hay conjuntos: al buscar una línea se miran todas las vías a la vez.'
        : `Aquí van las líneas cuyo número, dividido entre ${numeroEscrito(total)}, da de resto ${conjunto}.`
    } ${POLITICA[nivel.reemplazo]}`,
    partes: estado.vias.map((_, via) => `${id}/via-${via}`),
    relaciones: [],
  };
}

function laVia(vista: Vista, indice: number, conjunto: number, via: number): PiezaViva | null {
  const { prefijo, configurado, carril } = vista;
  const nivel = configurado.cache.niveles[indice];
  const dentro = carril.cache.niveles[indice]?.conjuntos[conjunto]?.vias[via];
  if (nivel === undefined || dentro === undefined || !conjuntosALaVista(vista, indice).includes(conjunto))
    return null;
  const padre = `${prefijo}nivel-${indice + 1}/conjunto-${conjunto}`;
  const proxima = proximaVia(configurado.cache, carril.cache, indice, conjunto);
  // Con reemplazo al azar no se dice a quién le tocará: todavía no se ha echado a suertes.
  const leToca = proxima?.via === via && proxima.criterio !== 'libre' && proxima.criterio !== 'azar';
  const base = { id: `${padre}/via-${via}`, padre, nombre: `Vía ${via}` };
  if (dentro === null) {
    return {
      ...base,
      valor: 'libre',
      explicacion: 'Un hueco para una línea, sin nada dentro.',
      partes: [],
      relaciones: [],
    };
  }
  const linea = lineaDe(nivel, conjunto, dentro.etiqueta);
  return {
    ...base,
    valor: `etiqueta ${dentro.etiqueta}${dentro.sucia ? ', sucia' : ''}${leToca ? ', la próxima en salir' : ''}`,
    explicacion: `Guarda la línea ${linea}.${
      dentro.sucia ? ' El bit de sucia dice que se ha escrito en ella y que la memoria aún no lo sabe.' : ''
    }${leToca ? ' Si llega otra línea a este conjunto, ocupará este sitio.' : ''}`,
    partes: [`${prefijo}nivel-${indice + 1}/copia-${linea}`],
    relaciones: [],
  };
}

const SITUACION = { quieta: ' en', sube: ', camino de', baja: ', que sale de' } as const;

function laCopia(vista: Vista, indice: number, linea: number, dato: number | null): PiezaViva | null {
  const { prefijo, configurado, carril } = vista;
  const id = `${prefijo}nivel-${indice + 1}/copia-${linea}`;
  const sitio = ubicar(configurado.cache, carril.cache, indice, linea);
  const viaje = sitio === null ? viajeDe(vista, id) : null;
  const valores = sitio === null ? viaje?.valores : copiaDe(carril.datos, indice, linea)?.valores;
  if (valores === undefined) return null;
  const celdas = datosDe(vista, linea);
  const nombre = configurado.cache.niveles[indice]?.nombre ?? '';
  if (dato !== null) {
    const posicion = celdas.indexOf(dato);
    const valor = valores[posicion];
    if (valor === undefined || valor === null || !vista.seAbren) return null;
    const vieja = enLaMemoria(vista, dato) !== valor;
    return {
      id: `${id}/dato-${dato}`,
      padre: id,
      nombre: `${nombreDelDato(configurado, dato, 0)} en la ${nombre}`,
      valor: valorLegible(configurado, dato, valor),
      explicacion: vieja
        ? `Es más nuevo que el de la memoria, donde todavía pone ${valorLegible(configurado, dato, enLaMemoria(vista, dato))}.`
        : 'Vale lo mismo que en la memoria.',
      partes: [],
      relaciones: [
        {
          tipo: 'copia',
          hacia: `${prefijo}memoria/linea-${linea}/dato-${dato}`,
          explicacion: vieja
            ? 'Se copió de ahí y después se ha escrito encima.'
            : 'Llegó con el resto de su línea.',
        },
      ],
    };
  }
  const datos = datosDeLaLinea(configurado, linea);
  const vieja = celdas.some((celda, posicion) => {
    const valor = valores[posicion] ?? null;
    return valor !== null && valor !== enLaMemoria(vista, celda);
  });
  return {
    id,
    padre:
      sitio === null
        ? `${prefijo}camino`
        : `${prefijo}nivel-${indice + 1}/conjunto-${sitio.conjunto}/via-${sitio.via}`,
    nombre: `Línea ${linea}${SITUACION[viaje?.sentido ?? 'quieta']} la ${nombre}`,
    valor: valoresLegibles(vista, linea, valores),
    explicacion:
      datos === null
        ? 'Una copia de la línea entera. El programa no tiene datos en ella: la has pedido tú.'
        : `Una copia de la línea entera: ${datos}.`,
    partes: vista.seAbren ? celdas.map((celda) => `${id}/dato-${celda}`) : [],
    relaciones:
      celdas.length === 0
        ? []
        : [
            {
              tipo: 'copia',
              hacia: `${prefijo}memoria/linea-${linea}`,
              explicacion: vieja
                ? 'Se copió de ahí, y desde entonces el programa ha escrito valores que ahí no han llegado.'
                : 'Tiene lo mismo que la original.',
            },
          ],
  };
}

/**
 * Cómo se llama algo que va de camino. Hacia arriba, como la copia que será al llegar; hacia abajo, como la
 * copia que era. Si la línea se queda donde estaba y solo baja lo escrito, es otra pieza.
 */
function nombreDeCamino(
  { prefijo, configurado, carril }: Vista,
  { desde, sentido, linea, valores }: Viaje,
): IdPieza {
  if (sentido === 'sube')
    return desde === 0 ? `${prefijo}dato-pedido` : `${prefijo}nivel-${desde}/copia-${linea}`;
  const seQueda = ubicar(configurado.cache, carril.cache, desde, linea) !== null;
  const entera = !seQueda && !valores.includes(null);
  return `${prefijo}nivel-${desde + 1}/${entera ? 'copia' : 'escritura'}-${linea}`;
}

const viajeDe = (vista: Vista, id: IdPieza): Viaje | null =>
  vista.carril.datos.viajes.find((viaje) => nombreDeCamino(vista, viaje) === id) ?? null;

/** De dónde sale y adónde va algo que está de camino: «la L2», «el núcleo». */
function extremos(
  { configurado }: Vista,
  { desde, sentido }: Viaje,
): { readonly origen: string; readonly destino: string } {
  const ultimo = desde === configurado.cache.niveles.length - 1;
  const arriba = desde === 0 ? 'el núcleo' : nombreDelSitio(configurado, desde - 1);
  return {
    origen: nombreDelSitio(configurado, desde),
    destino: sentido === 'sube' ? arriba : nombreDelSitio(configurado, ultimo ? 'memoria' : desde + 1),
  };
}

function elCamino(vista: Vista): PiezaViva | null {
  const { prefijo, padre, carril } = vista;
  const { viajes } = carril.datos;
  if (viajes.length === 0) return null;
  return {
    id: `${prefijo}camino`,
    padre,
    nombre: 'Lo que va de camino',
    valor: enumerar(
      viajes.map((viaje) =>
        viaje.desde === 0 && viaje.sentido === 'sube' ? 'el dato pedido' : `la línea ${viaje.linea}`,
      ),
    ),
    explicacion: 'Lo que ha salido de un sitio y todavía no ha llegado a otro.',
    partes: viajes.map((viaje) => nombreDeCamino(vista, viaje)),
    relaciones: [],
  };
}

function elDatoPedido(vista: Vista): PiezaViva | null {
  const { prefijo, configurado, carril } = vista;
  const id = `${prefijo}dato-pedido`;
  const viaje = viajeDe(vista, id);
  const peticion = peticionVisible(carril);
  if (viaje === null || peticion === null) return null;
  const { celda, direccion } = peticion;
  const valor = celda === null ? undefined : viaje.valores[datosDe(vista, viaje.linea).indexOf(celda)];
  return {
    id,
    padre: `${prefijo}camino`,
    nombre: 'El dato pedido',
    valor:
      valor === undefined || valor === null
        ? 'un byte sin datos del programa'
        : valorLegible(configurado, celda, valor),
    explicacion: `Es ${nombreDelDato(configurado, celda, direccion)}. De toda la línea, al núcleo solo sube lo que ha pedido.`,
    partes: [],
    relaciones: [
      { tipo: 'alimenta', hacia: `${prefijo}nucleo`, explicacion: 'Va a un registro del núcleo.' },
    ],
  };
}

function laEscritura(vista: Vista, id: IdPieza): PiezaViva | null {
  const viaje = viajeDe(vista, id);
  if (viaje === null) return null;
  const { origen, destino } = extremos(vista, viaje);
  return {
    id,
    padre: `${vista.prefijo}camino`,
    nombre: `Escritura en la línea ${viaje.linea}`,
    valor: valoresLegibles(vista, viaje.linea, viaje.valores),
    explicacion: `Baja de ${origen} a ${destino} con lo que se ha escrito.`,
    partes: [],
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// La memoria y la gemela

function laMemoria(vista: Vista, linea: number | null, dato: number | null): PiezaViva | null {
  const { prefijo, padre, configurado, carril, latencias, preparado } = vista;
  const id = `${prefijo}memoria`;
  const lineas = lineasConDatos(vista);
  const { bytesPorLinea } = primerNivel(vista);
  if (linea === null) {
    return {
      id,
      padre,
      nombre: 'Memoria',
      valor: `${contar(lineas.length, 'línea')} con datos del programa`,
      explicacion: `Aquí están todos los datos. La caché la ve partida en líneas de ${bytesPorLinea} bytes, y nunca trae menos de una.`,
      cifras: [
        loQueTarda(latencias.at(-1) ?? 0, DREPPER.latencias.memoria),
        {
          nombre: 'Líneas que ha entregado',
          valor: numeroEscrito(carril.cache.cuentas.lineasDeMemoria),
          categoria: 'ilustracion',
        },
        {
          nombre: 'Escrituras que ha recibido',
          valor: numeroEscrito(carril.cache.cuentas.escriturasEnMemoria),
          categoria: 'ilustracion',
        },
      ],
      partes: lineas.map((otra) => `${id}/linea-${otra}`),
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: `${prefijo}nivel-${quienRecibe(vista, configurado.cache.niveles.length) + 1}`,
          explicacion: 'Entrega líneas enteras a quien no las tiene.',
        },
      ],
    };
  }
  const celdas = datosDe(vista, linea);
  if (celdas.length === 0) return null;
  const valores = celdas.map((celda) => enLaMemoria(vista, celda));
  if (dato !== null) {
    const celda = preparado.celdas[dato];
    if (celda === undefined || !celdas.includes(dato) || !vista.seAbren) return null;
    const valor = enLaMemoria(vista, dato);
    const escrito = carril.escrito[dato] ?? valor;
    const relaciones: RelacionViva[] = [];
    if (celda.esPuntero) {
      const destino = preparado.celdas.findIndex(({ direccion }) => direccion === valor);
      const lineaDestino = Math.floor(valor / bytesPorLinea);
      if (destino !== -1) {
        relaciones.push({
          tipo: 'apunta',
          hacia: `${id}/linea-${lineaDestino}/dato-${destino}`,
          explicacion: `Guarda la dirección de ${codigo(preparado.celdas[destino]?.nombre ?? '')}, el siguiente de la cadena.`,
        });
      }
    }
    return {
      id: `${id}/linea-${linea}/dato-${dato}`,
      padre: `${id}/linea-${linea}`,
      nombre: `${codigo(celda.nombre)} en la memoria`,
      valor: `${valorLegible(configurado, dato, valor)}${escrito === valor ? '' : ' (viejo)'}`,
      explicacion: `Está en la dirección ${codigo(hexadecimal(celda.direccion, cifrasDe(configurado)))} y ocupa ${contar(celda.bytes, 'byte')}.${
        escrito === valor
          ? ''
          : ` El programa ha escrito ${valorLegible(configurado, dato, escrito)}, pero ese valor aún no ha llegado hasta aquí.`
      }`,
      partes: [],
      relaciones,
    };
  }
  const presentes = configurado.cache.niveles.flatMap(({ nombre }, nivel) =>
    ubicar(configurado.cache, carril.cache, nivel, linea) === null ? [] : [nombre],
  );
  const principio = codigo(hexadecimal(linea * bytesPorLinea, cifrasDe(configurado)));
  return {
    id: `${id}/linea-${linea}`,
    padre: id,
    nombre: `Línea ${linea} de la memoria`,
    valor: `${valoresLegibles(vista, linea, valores)}${presentes.length === 0 ? '' : ` (copiada en ${enumerar(presentes)})`}`,
    explicacion: `Son los ${bytesPorLinea} bytes que empiezan en ${principio}: ${datosDeLaLinea(configurado, linea) ?? ''}. ${
      presentes.length === 0
        ? 'Ahora no está copiada en ninguna caché.'
        : `Ahora hay copia en ${enumerar(presentes.map((nombre) => `la ${nombre}`))}.`
    }`,
    partes: vista.seAbren ? celdas.map((celda) => `${id}/linea-${linea}/dato-${celda}`) : [],
    relaciones: [],
  };
}

function laGemela(vista: Vista, resto: string): PiezaViva | null {
  const { prefijo, padre, carril, gemela } = vista;
  if (!gemela) return null;
  const id = `${prefijo}gemela`;
  const nivel = primerNivel(vista);
  const dentro = carril.cache.niveles[0].equivalente;
  if (resto === '') {
    return {
      id,
      padre,
      nombre: 'La misma caché sin conjuntos',
      valor: `${dentro.length} de ${contar(lineasDe(nivel), 'línea')}`,
      explicacion: `Recibe las mismas peticiones y le caben las mismas líneas, pero cada una puede ir a cualquier hueco, y sale siempre la que lleva más tiempo sin usarse. Si aquí habría sido un acierto y en la de verdad es un fallo, la culpa es ${
        nivel.reemplazo === 'lru'
          ? 'del reparto en conjuntos'
          : 'del reparto en conjuntos o de cómo se elige la que sale'
      }.`,
      partes: dentro.map((linea) => `${id}/linea-${linea}`),
      relaciones: [
        {
          tipo: 'describe',
          hacia: `${prefijo}nivel-1`,
          explicacion: 'Con ella se decide de qué clase es cada fallo.',
        },
      ],
    };
  }
  const linea = Number(/^linea-(\d+)$/u.exec(resto)?.[1] ?? Number.NaN);
  const puesto = dentro.indexOf(linea);
  if (puesto === -1) return null;
  const ultima = puesto === dentro.length - 1 && dentro.length === lineasDe(nivel);
  return {
    id: `${id}/linea-${linea}`,
    padre: id,
    nombre: `Línea ${linea} en la caché sin conjuntos`,
    valor:
      puesto === 0
        ? 'la última que se ha usado'
        : `${contar(puesto, 'línea')} usadas después`.replace('1 línea usadas', '1 línea usada'),
    explicacion: ultima
      ? 'Es la que lleva más tiempo sin usarse: si llega una línea nueva, saldrá esta.'
      : 'Sigue dentro porque desde que se usó no han pasado tantas líneas distintas como caben.',
    partes: [],
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// Buscar una pieza por su nombre

const RUTA_DE_NIVEL = /^nivel-(\d+)(?:\/conjunto-(\d+)(?:\/via-(\d+))?|\/copia-(\d+)(?:\/dato-(\d+))?)?$/u;
const RUTA_DE_ESCRITURA = /^nivel-\d+\/escritura-\d+$/u;
const RUTA_DE_MEMORIA = /^memoria(?:\/linea-(\d+)(?:\/dato-(\d+))?)?$/u;

const numeroO = (texto: string | undefined): number | null => (texto === undefined ? null : Number(texto));

function examinarEn(vista: Vista, ruta: string): PiezaViva | null {
  const [raiz = '', ...detras] = ruta.split('/');
  const resto = detras.join('/');
  switch (raiz) {
    case 'programa':
      return elPrograma(vista, resto);
    case 'nucleo':
      return resto === '' ? elNucleo(vista) : null;
    case 'direccion':
      return laDireccion(vista, resto);
    case 'camino':
      return resto === '' ? elCamino(vista) : null;
    case 'dato-pedido':
      return resto === '' ? elDatoPedido(vista) : null;
    case 'gemela':
      return laGemela(vista, resto);
    case 'memoria': {
      const partes = RUTA_DE_MEMORIA.exec(ruta);
      return partes === null ? null : laMemoria(vista, numeroO(partes[1]), numeroO(partes[2]));
    }
    default: {
      if (RUTA_DE_ESCRITURA.test(ruta)) return laEscritura(vista, `${vista.prefijo}${ruta}`);
      const partes = RUTA_DE_NIVEL.exec(ruta);
      if (partes === null) return null;
      const indice = Number(partes[1]) - 1;
      const [conjunto, via, copia, dato] = [partes[2], partes[3], partes[4], partes[5]].map(numeroO);
      if (copia !== null && copia !== undefined) return laCopia(vista, indice, copia, dato ?? null);
      if (conjunto === null || conjunto === undefined) return elNivel(vista, indice);
      return via === null || via === undefined
        ? elConjunto(vista, indice, conjunto)
        : laVia(vista, indice, conjunto, via);
    }
  }
}

function elCarril(vista: Vista, id: IdPieza): PiezaViva {
  const { configurado, carril, preparado } = vista;
  const fallos = carril.marcas.filter((marca) => marca !== 'acierto').length;
  const { ultimo } = carril;
  return {
    id,
    padre: null,
    nombre: configurado.nombre,
    valor: `${numeroEscrito(carril.empezados)} de ${contar(preparado.pasos.length, 'acceso')}, ${contar(fallos, 'fallo')}, ${contar(carril.ciclos, 'ciclo')}`,
    explicacion:
      ultimo === null
        ? 'Un programa con su propia caché, que empieza vacía.'
        : `Un programa con su propia caché. Su último acceso ha sido un ${NOMBRE_DE_MARCA[ultimo.marca]}.`,
    partes: raices(vista),
    relaciones: [],
  };
}

/** Las piezas de primer nivel que son de un carril: la suya o, si es el único, todas. */
export function piezasDelCarril(estado: EstadoDeMesa, indice: number): readonly IdPieza[] {
  const vista = vistas(estado)[indice];
  if (vista === undefined) return [];
  return vista.padre === null ? raices(vista) : [vista.padre];
}

export const piezas = (estado: EstadoDeMesa): readonly IdPieza[] =>
  estado.carriles.flatMap((_, indice) => piezasDelCarril(estado, indice));

function buscar(estado: EstadoDeMesa, id: IdPieza): PiezaViva | null {
  for (const vista of vistas(estado)) {
    if (vista.padre === id) return elCarril(vista, id);
    if (id.startsWith(vista.prefijo)) return examinarEn(vista, id.slice(vista.prefijo.length));
  }
  return null;
}

export const examinar = recordarPiezas(buscar);
