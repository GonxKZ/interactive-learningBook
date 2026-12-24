/**
 * Una escalera de llamadas. Cada función es un bloque de papel, y la que pasa a ser `async` se pinta de cobre y se parte
 * en dos por el `await`, que es donde se puede quedar parada. El cambio entra por el escalón de abajo y sube hasta el
 * bucle. Delante, en el suelo, las que no están en ese camino.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'el-cambio': ['precio', 'total', 'pagina', 'bucle', 'informe', 'iva', 'sorted'],
} as const;
type Pieza = (typeof RECORRIDOS)['el-cambio'][number];
/** Las del camino, en el orden en que las alcanza el cambio. */
const CAMINO = ['precio', 'total', 'pagina'] as const;
type DelCamino = (typeof CAMINO)[number];

export interface Estado {
  /** Cuántas del camino son ya `async`. */
  readonly cambiadas: number;
  readonly toca: Pieza | null;
  /** Lo que se ha arreglado de las de fuera: el informe tiene su bucle, y `sorted`, los precios hechos. */
  readonly arregladas: ReadonlySet<Pieza>;
}
export const REPOSO: Estado = { cambiadas: 3, toca: null, arregladas: new Set(['informe', 'sorted']) };
export const estadoDelPaso = ((nombre, paso) => {
  const suyo = RECORRIDOS[suRecorrido(RECORRIDOS, nombre)];
  const toca = suPaso(suyo, paso);
  return {
    cambiadas: Math.min(paso + 1, CAMINO.length),
    toca,
    arregladas: new Set(suyo.slice(0, paso + 1)),
  };
}) satisfies EstadoDelPaso<Estado>;

/* ---- La escalera ---- */

const PASO = 12.2;
const SUBE = 2.5;
const SUELO = 0.8;
const ESCALONES = [...CAMINO, 'bucle'] as const;
type Escalon = (typeof ESCALONES)[number];
/** El centro de cada escalón, a la altura en que se pisa. */
const escalon = (cual: Escalon): V3 => {
  const i = ESCALONES.indexOf(cual);
  return [(i - 1.5) * PASO, SUELO + i * SUBE, -3];
};
const FONDO = 6;
const escalera: readonly Solido[] = ESCALONES.map((cual, i) => {
  const [x, y, z] = escalon(cual);
  return caja(`escalon-${cual}`, null, [x, SUELO, z], [PASO, Math.max(0.05, y - SUELO), FONDO], 'carton', {
    tono: 0.1 * i - 0.1,
    canto: 0.12,
  });
});

/* ---- Una función ---- */

const ALTO = 2;
const CUERPO = 1.75;
/** Lo que miden sus dos mitades, partida: el nombre a un lado, lo que hace después de esperar al otro. */
const MITADES = [6.5, 1.5] as const;
const HUECO = 3.5;
const ENTERO = MITADES[0] + MITADES[1];

/**
 * Con la lámina entera delante, el cobre refleja menos luz cuanto más a la derecha está, y las tres parecerían de
 * colores distintos. Aquí se le devuelve a cada mitad lo que pierde. De cerca, cada una queda en el centro.
 */
const REFLEJO: Readonly<Record<DelCamino, readonly [number, number]>> = {
  precio: [0, 0.1],
  total: [0.1, 0.9],
  pagina: [1.05, 1.15],
};

interface Bloque {
  readonly pieza: Pieza;
  readonly en: V3;
  readonly partida?: boolean;
  readonly material?: Material;
  readonly luz?: number;
  /** Lo que se aclara cada mitad. */
  readonly tonos?: readonly [number, number];
}
/** Dónde queda el hueco de una función partida. */
const huecoDe = ([x, y, z]: V3): V3 => [x + (MITADES[0] - MITADES[1]) / 2, y, z];

/** Entera es un solo bloque, con la segunda mitad guardada dentro. Partida, sale por la derecha y deja sitio al `await`. */
function funcion({
  pieza,
  en: [x, y, z],
  partida = false,
  material = 'papel',
  luz = 0,
  tonos = [0, 0],
}: Bloque): Solido[] {
  const [primera, segunda] = MITADES;
  const ancho = primera + HUECO + segunda;
  const suyo = partida ? 'cobre' : material;
  const comun = { luz, canto: 0.16 };
  return [
    caja(
      `${pieza}/nombre`,
      pieza,
      [partida ? x - ancho / 2 + primera / 2 : x, y, z],
      [partida ? primera : ENTERO, ALTO, 3.6],
      suyo,
      {
        ...comun,
        tono: tonos[0],
        impresos: partida
          ? [letra('async', 1.2, [0, -1]), letra(pieza, CUERPO, [0, 0.55])]
          : [letra(pieza, CUERPO)],
      },
    ),
    caja(
      `${pieza}/despues`,
      pieza,
      [partida ? x + ancho / 2 - segunda / 2 : x, y, z],
      [segunda, partida ? ALTO : ALTO * 0.8, partida ? 3.6 : 3],
      suyo,
      { ...comun, tono: tonos[1] },
    ),
    // Lo que se escribe en el hueco, inclinado hacia quien lee. Con la función entera está dentro del bloque.
    caja(
      `${pieza}/await`,
      pieza,
      [partida ? huecoDe([x, y, z])[0] : x, y + 0.35, partida ? z + 0.9 : z],
      partida ? [HUECO, 0.25, 1.7] : [1, 0.2, 1],
      'electrodo',
      { giro: [partida ? 34 : 0, 0, 0], luz, impresos: partida ? [letra('await', 1.02)] : [] },
    ),
  ];
}

/* ---- El bucle ---- */

/** Un anillo con las que están a medias, y el sitio por el que las hace seguir. */
function anillo(
  id: string,
  pieza: Pieza,
  en: V3,
  radio: number,
  { gira = 0, luz = 0, cuantas = 8 } = {},
): Solido[] {
  const [x, y, z] = en;
  const alto = radio * 0.3;
  return [
    {
      id,
      pieza,
      forma: 'vaso',
      en,
      mide: [2 * radio, alto, 2 * radio],
      pared: radio * 0.13,
      material: 'tungsteno',
      luz,
    },
    ...Array.from({ length: cuantas }, (_, i): Solido => {
      const angulo = ((i + gira) * 2 * Math.PI) / cuantas - Math.PI / 2;
      return {
        id: `${id}/${String(i)}`,
        pieza,
        forma: 'cilindro',
        en: [x + radio * 0.62 * Math.cos(angulo), y + 0.1, z + radio * 0.62 * Math.sin(angulo)],
        mide: [radio * 0.36, alto * 1.35, radio * 0.36],
        material: i === 0 ? 'cobre' : 'papel',
        luz: i === 0 ? Math.max(luz, 0) : 0,
      };
    }),
  ];
}

/* ---- Las de fuera del camino, en el suelo ---- */

const SITIO: Readonly<Record<'iva' | 'informe' | 'sorted', V3>> = {
  sorted: [-1.62 * PASO, SUELO, 6.4],
  iva: [-0.42 * PASO, SUELO, 6.4],
  informe: [1.5 * PASO, SUELO, 6.4],
};
const SU_BUCLE: V3 = [2.2, SUELO, 3];
/** Lo que se le da hecho a `sorted`: los precios del programa del capítulo. */
const PRECIOS = ['pan 2', 'queso 9'] as const;

const sube = ([x, y, z]: V3, dx: number, dy: number, dz: number): V3 => [x + dx, y + dy, z + dz];

function solidosDe({ cambiadas, toca, arregladas }: Estado): readonly Solido[] {
  const esAsync = (pieza: DelCamino): boolean => CAMINO.indexOf(pieza) < cambiadas;
  const luzDe = (pieza: Pieza): number => (toca === pieza ? 0.9 : 0);
  const viva = (pieza: Pieza): number => (toca === pieza ? 1 : 0);
  /** De dónde sale la llamada de una función: de su hueco, si está partida, y si no, de su costado. */
  const saleDe = (pieza: DelCamino): V3 =>
    esAsync(pieza)
      ? sube(huecoDe(escalon(pieza)), 0, 0.1, -1.1)
      : sube(escalon(pieza), -ENTERO / 2, ALTO * 0.6, 0.4);
  const llamada = (de: DelCamino, a: DelCamino): readonly Solido[] =>
    flecha(
      `${de}-llama-a-${a}`,
      de,
      saleDe(de),
      sube(escalon(a), esAsync(a) ? 4.6 : ENTERO / 2 - 0.6, ALTO, -1),
      { arco: 1.6, radio: 0.13, material: esAsync(a) ? 'cobre' : 'estaño' },
      { luz: viva(de) },
    );

  const conPuente = arregladas.has('informe');
  const conPrecios = arregladas.has('sorted');
  const delInforme = sube(SITIO.informe, -ENTERO / 2, ALTO * 0.6, -1);
  const enSuBucle = sube(SU_BUCLE, 1.9, 0.6, 0.4);
  return [
    ...escalera,
    ...CAMINO.flatMap((pieza) =>
      funcion({
        pieza,
        en: escalon(pieza),
        partida: esAsync(pieza),
        luz: luzDe(pieza),
        ...(toca === null && { tonos: REFLEJO[pieza] }),
      }),
    ),
    ...anillo('bucle', 'bucle', escalon('bucle'), 3.6, {
      gira: toca === 'bucle' ? 1 : 0,
      luz: luzDe('bucle'),
    }),
    ...llamada('total', 'precio'),
    ...llamada('pagina', 'total'),
    ...flecha(
      'el-bucle-la-hace-seguir',
      'bucle',
      sube(escalon('bucle'), -3.4, 0.9, 0),
      sube(escalon('pagina'), 4.6, ALTO, -1),
      { arco: 1.6, radio: 0.13, material: esAsync('pagina') ? 'cobre' : 'estaño' },
      { luz: viva('bucle') },
    ),
    // La red por la que pregunta `precio`, y la tabla que miraba antes.
    ...red(esAsync('precio'), viva('precio')),

    // El informe usa `total`. Desde que es `async`, la llamada se queda corta hasta que arranca un bucle.
    ...funcion({ pieza: 'informe', en: SITIO.informe, luz: luzDe('informe') }),
    ...anillo('bucle-del-informe', 'informe', conPuente ? SU_BUCLE : SITIO.informe, conPuente ? 2 : 0.5, {
      gira: toca === 'informe' ? 1 : 0,
      luz: luzDe('informe'),
      cuantas: 5,
    }),
    tarjeta(
      'asyncio-run',
      'informe',
      conPuente ? sube(SU_BUCLE, 2.4, 0, 3) : SITIO.informe,
      { renglones: conPuente ? ['asyncio.run'] : [], cuerpo: conPuente ? 1.32 : 0.2, grosor: 0.2 },
      { luz: conPuente ? luzDe('informe') : 0 },
    ),
    ...flecha(
      'informe-llama',
      'informe',
      delInforme,
      conPuente ? enSuBucle : sube(delInforme, -2.4, 1.2, -1),
      { arco: 1.4, radio: 0.12, material: 'estaño' },
      { luz: viva('informe') },
    ),
    ...flecha(
      'informe-llama-a-total',
      'informe',
      conPuente ? sube(SU_BUCLE, -1.5, 0.6, -0.9) : delInforme,
      sube(escalon('total'), (MITADES[0] + HUECO) / 2, ALTO * 0.4, 1.8),
      { arco: 1.2, radio: 0.12, tendida: conPuente, material: 'cobre' },
      { luz: viva('informe') },
    ),

    ...funcion({ pieza: 'iva', en: SITIO.iva, luz: luzDe('iva') }),
    ...flecha(
      'total-llama-a-iva',
      'iva',
      sube(escalon('total'), -3, 0, FONDO / 2),
      sube(SITIO.iva, -0.6, ALTO, -0.8),
      { arco: 0.6, radio: 0.12, material: 'estaño' },
      { luz: viva('iva') },
    ),
    ...flecha(
      'informe-llama-a-iva',
      'iva',
      sube(SITIO.informe, -ENTERO / 2, 0.3, 1.5),
      sube(SITIO.iva, ENTERO / 2, 0.5, 1.5),
      { arco: 0.1, radio: 0.12, material: 'estaño' },
      { luz: viva('iva') },
    ),

    // `sorted` no es nuestra. Lo que pide a `precio` da en un tope, y se le dan los precios hechos.
    ...funcion({ pieza: 'sorted', en: SITIO.sorted, material: 'aluminio', luz: luzDe('sorted') }),
    caja('tope', 'sorted', [SITIO.sorted[0] - 1.5, SUELO, 1.4], [3, 2.6, 0.3], 'tungsteno', {
      luz: viva('sorted') * 0.5,
    }),
    ...flecha(
      'sorted-llama-a-precio',
      'sorted',
      sube(SITIO.sorted, -1.5, ALTO, -1),
      [SITIO.sorted[0] - 1.5, SUELO + 1.6, 1.8],
      { arco: 0.9, radio: 0.12, material: 'estaño' },
      { luz: viva('sorted') },
    ),
    ...PRECIOS.map((cual, i) =>
      tarjeta(
        `hecho-${String(i)}`,
        'sorted',
        conPrecios ? sube(SITIO.sorted, -2.3 + i * 5.7, 0, 3.3) : sube(SITIO.sorted, 0, 0.2, 0),
        { renglones: conPrecios ? [cual] : [], cuerpo: conPrecios ? 1.15 : 0.2, grosor: 0.3 },
        { luz: conPrecios ? luzDe('sorted') : 0 },
      ),
    ),
  ];
}

/** Un armario de otra casa, y el cable que sale del hueco de `precio`. Antes de cambiar, el cable está recogido. */
function red(encendida: boolean, luz: number): readonly Solido[] {
  const [x, y, z] = escalon('precio');
  const donde: V3 = [x - PASO * 0.72, SUELO, z - 1];
  return [
    caja('otro-servidor', 'precio', donde, [3.4, 5.6, 3.4], 'plastico', { canto: 0.15 }),
    {
      id: 'otro-servidor/bandejas',
      pieza: 'precio',
      forma: 'caja',
      en: [donde[0], SUELO + 0.7, donde[2] + 1.75],
      mide: [2.7, 0.6, 0.2],
      material: 'aluminio',
      copias: { cuantas: [1, 5, 1], paso: [1, 0.95, 1] },
      luz: encendida ? luz : 0,
    },
    ...flecha(
      'por-la-red',
      'precio',
      encendida ? sube(huecoDe([x, y, z]), 0, 0.1, -1.1) : sube([x, y, z], -ENTERO / 2, 1, -1),
      [donde[0] + 1.7, SUELO + 4.2, donde[2]],
      { arco: 2.4, radio: 0.13, tendida: encendida, material: 'cobre' },
      { luz },
    ),
  ];
}

const conSuelo = (solidos: readonly Solido[]): readonly Solido[] => [
  bandeja('suelo', null, solidos, { margen: 0.5, grosor: 0.5, material: 'carton' }, { tono: -0.3 }),
  ...solidos.map((solido): Solido => ({ aparte: [0, solido.pieza === undefined ? 0 : 1.6, 0], ...solido })),
];

const enReposo = conSuelo(solidosDe(REPOSO));
const { pose } = conCamara(enReposo, { grados: -12, altura: 41 });
const [suelo] = enReposo;
/** El suelo es el mismo en todos los pasos, para que no cambie de tamaño al partirse un bloque. */
export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose,
  solidos: [...(suelo === undefined ? [] : [suelo]), ...conSuelo(solidosDe(estado)).slice(1)],
});
