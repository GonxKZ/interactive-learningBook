/**
 * El tipo es una ficha que hace un camino. La plantilla es la carretera, con la condición a la entrada y el cuerpo al
 * final, y el concepto es un control que se pone encima, con dos barreras. Si una no sube, la ficha se va por delante y
 * no llega al cuerpo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas, Tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Sitio = 'llamada' | 'deduce' | 'condicion' | 'objetos' | 'suma' | 'resultado' | 'si' | 'no' | 'cuerpo';

export interface Estado {
  readonly tipo: 'Compra' | 'int';
  /** Por dónde ha pasado la ficha. Está en el último. */
  readonly camino: readonly Sitio[];
  readonly error?: boolean;
  readonly mira?: string;
}

const HASTA_LA_SUMA: readonly Sitio[] = ['llamada', 'deduce', 'condicion', 'objetos', 'suma'];
const DEL_INT: readonly Sitio[] = [...HASTA_LA_SUMA, 'resultado', 'si', 'cuerpo'];
const RETIRADA: readonly Sitio[] = [...HASTA_LA_SUMA, 'no'];
export const REPOSO: Estado = { tipo: 'Compra', camino: RETIRADA, error: true };

const conCompra = (camino: readonly Sitio[], mira: string, error = false): Estado => ({
  tipo: 'Compra',
  camino,
  mira,
  error,
});
const conInt = (cuantos: number, mira: string): Estado => ({
  tipo: 'int',
  camino: DEL_INT.slice(0, cuantos),
  mira,
});
export const estadoDelPaso = pasosDe<Estado>({
  'preguntar-por-compra': [
    conCompra(HASTA_LA_SUMA.slice(0, 1), 'llamada'),
    conCompra(HASTA_LA_SUMA.slice(0, 2), 'deduce'),
    conCompra(HASTA_LA_SUMA.slice(0, 3), 'plantilla/condicion'),
    conCompra(HASTA_LA_SUMA.slice(0, 4), 'concepto/objetos'),
    conCompra(HASTA_LA_SUMA, 'concepto/suma'),
    conCompra(RETIRADA, 'no'),
    conCompra(RETIRADA, 'error', true),
  ],
  'preguntar-por-int': [
    conInt(2, 'deduce'),
    conInt(3, 'plantilla/condicion'),
    conInt(5, 'concepto/suma'),
    conInt(6, 'concepto/resultado'),
    conInt(7, 'si'),
    conInt(8, 'plantilla/cuerpo'),
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.2;
/** Lo de detrás está más lejos, y lleva la letra más grande. */
const CUERPO_DE_DETRAS = 1.6;
const GROSOR = 0.5;
/** Lo que mide de hondo un cartel, con dos renglones o con uno. */
const [DE_DOS, DE_UNO] = [3.8, 2.6];
/** Del centro de un cartel de dos renglones al de la ficha que se para delante. */
const DELANTE = 3.4;
/** La carretera, y el control encima. */
const PISO: Readonly<Record<'carretera' | 'control', number>> = { carretera: SUELO, control: 2 * SUELO };

interface EnSuSitio {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly hondo: number;
}
const DETRAS = -11.2;
const EN_MEDIO = -0.6;
const DEBAJO = 8.2;
const EN: Readonly<Record<Sitio, EnSuSitio>> = {
  llamada: { x: -14.9, y: SUELO, z: DETRAS, hondo: DE_DOS },
  deduce: { x: 0.4, y: SUELO, z: DETRAS, hondo: DE_DOS },
  condicion: { x: -18.4, y: PISO.carretera, z: EN_MEDIO, hondo: DE_DOS },
  objetos: { x: -9.2, y: PISO.control, z: EN_MEDIO, hondo: DE_DOS },
  suma: { x: -0.4, y: PISO.control, z: EN_MEDIO, hondo: DE_DOS },
  resultado: { x: 9.6, y: PISO.control, z: EN_MEDIO, hondo: DE_DOS },
  si: { x: 19.2, y: SUELO, z: DETRAS, hondo: DE_DOS },
  no: { x: -0.4, y: SUELO, z: DEBAJO, hondo: DE_UNO },
  cuerpo: { x: 20.7, y: PISO.carretera, z: EN_MEDIO, hondo: DE_DOS },
};
/** Dónde se para la ficha: delante del cartel, para no tapar lo que pone. */
const pararse = (sitio: Sitio): V3 => {
  const { x, y, z, hondo } = EN[sitio];
  return [x, y, z + DELANTE - (DE_DOS - hondo) / 2];
};
const lugar = (sitio: Sitio): V3 => [EN[sitio].x, EN[sitio].y, EN[sitio].z];

/** El control se levanta entero, con lo que lleva encima, y debajo se ve la firma de la plantilla. */
const DEL_CONTROL: Mas = { aparte: [0, 3.2, 0], turno: 0.5 };

/** Un brazo a rayas sobre su poste. Bajado cruza el camino, y levantado lo deja libre. */
function barrera(id: string, pieza: string, x: number, abierta: boolean, luz: number): readonly Solido[] {
  const eje: V3 = [x, PISO.control + 1.6, EN_MEDIO + DELANTE + 1.9];
  const grados = abierta ? 74 : 0;
  const [sube, entra] = [Math.sin((grados * Math.PI) / 180), Math.cos((grados * Math.PI) / 180)];
  const TROZO = 0.95;
  return [
    caja(`${id}-poste`, pieza, [x, PISO.control, eje[2]], [0.9, 2.3, 0.9], 'resina', DEL_CONTROL),
    ...[0, 1, 2, 3].map((i): Solido => {
      const lejos = 0.75 + i * TROZO;
      return caja(
        `${id}-brazo-${String(i)}`,
        pieza,
        [x, eje[1] + sube * lejos, eje[2] - entra * lejos],
        [0.5, 0.45, TROZO],
        i % 2 === 0 ? 'cobre' : 'papel',
        { ...DEL_CONTROL, giro: [grados, 0, 0], luz },
      );
    }),
  ];
}

function solidos({ tipo, camino, error = false, mira }: Estado): readonly Solido[] {
  const luz = (pieza: string): number => (mira === pieza ? 1 : 0);
  const pasa = (sitio: Sitio): boolean => camino.includes(sitio);
  const cartel = (sitio: Sitio, pieza: string, que: Tarjeta, mas: Mas = {}): Solido =>
    tarjeta(
      sitio,
      pieza,
      lugar(sitio),
      { cuerpo: CUERPO, ancho: 8.4, fondo: EN[sitio].hondo, grosor: GROSOR, ...que },
      { luz: luz(pieza), ...mas },
    );
  /** El cartón de un sitio, con el hueco en el que se para la ficha. */
  const apoyo = (sitio: Sitio, pieza: string, ancho: number): Solido => {
    const { x, z, hondo } = EN[sitio];
    const [de, a] = [z - hondo / 2, pararse(sitio)[2] + 1.1];
    const hueco = caja('hueco', null, [x, SUELO, (de + a) / 2], [ancho, 1, a - de], 'papel');
    return bandeja(`suelo-${sitio}`, pieza, [hueco], { margen: 0.5, grosor: SUELO });
  };
  const sabido = pasa('deduce') ? tipo : 'T';
  const sePuede = tipo === 'int';
  const [fx, fy, fz] = pararse(camino.at(-1) ?? 'llamada');
  const enElControl = ['objetos', 'suma', 'resultado'].includes(camino.at(-1) ?? '');
  const alto = SUELO + GROSOR;
  const encima = PISO.control + GROSOR;
  const hilo = (
    id: string,
    pieza: string,
    [de, a]: readonly [V3, V3],
    tendida: boolean,
    { arco = 0.9, ...mas }: Mas & { readonly arco?: number } = {},
  ): readonly Solido[] => flecha(id, pieza, de, a, { tendida, arco }, mas);
  return [
    apoyo('llamada', 'llamada', 16),
    cartel('llamada', 'llamada', {
      renglones: tipo === 'Compra' ? ['total(compras)'] : ['total(std::vector', '{5, 20, 12})'],
      cuerpo: tipo === 'Compra' ? CUERPO_DE_DETRAS : CUERPO,
      ancho: 16,
    }),
    apoyo('deduce', 'deduce', 12),
    cartel('deduce', 'deduce', {
      renglones: [`T = ${pasa('deduce') ? tipo : '?'}`],
      cuerpo: CUERPO_DE_DETRAS,
      ancho: 12,
    }),
    caja('carretera', 'plantilla', [0.9, 0, -0.3], [48.4, SUELO, 10.6], 'carton', {
      impresos: [letra('T total(std::vector<T> const& v)', CUERPO, [-0.7, 4])],
    }),
    cartel('condicion', 'plantilla/condicion', {
      renglones: ['Sumable', pasa('condicion') ? `<${tipo}>` : '<T>'],
    }),
    cartel('cuerpo', 'plantilla/cuerpo', { renglones: ['suma =', 'suma + uno'], ancho: 8.9 }),
    caja('control', 'concepto', [0.2, SUELO, -0.3], [27.4, SUELO, 9.9], 'aluminio', DEL_CONTROL),
    tarjeta(
      'nombre-del-concepto',
      'concepto',
      [0.2, PISO.control, -4],
      {
        renglones: ['concept Sumable'],
        cuerpo: CUERPO,
        ancho: 26.6,
        fondo: 1.9,
        grosor: GROSOR,
        material: 'resina',
      },
      DEL_CONTROL,
    ),
    cartel('objetos', 'concepto/objetos', { renglones: [`${sabido} a`, `${sabido} b`] }, DEL_CONTROL),
    cartel(
      'suma',
      'concepto/suma',
      { renglones: ['a + b', pasa('suma') ? (sePuede ? 'es int' : 'no existe') : '…'] },
      DEL_CONTROL,
    ),
    cartel(
      'resultado',
      'concepto/resultado',
      { renglones: ['same_as', pasa('resultado') ? `<${tipo}>` : '<T>'] },
      DEL_CONTROL,
    ),
    ...barrera('barrera-suma', 'concepto/suma', 4.7, sePuede && pasa('suma'), luz('concepto/suma')),
    ...barrera(
      'barrera-resultado',
      'concepto/resultado',
      13.2,
      sePuede && pasa('resultado'),
      luz('concepto/resultado'),
    ),
    apoyo('si', 'si', 11),
    cartel('si', 'si', {
      renglones: ['se cumple'],
      cuerpo: CUERPO_DE_DETRAS,
      ancho: 11,
      letra: 'interfaz',
    }),
    apoyo('no', 'no', 8.4),
    cartel('no', 'no', { renglones: ['se retira'], letra: 'interfaz' }),
    ...[
      tarjeta(
        'error',
        'error',
        [14.6, SUELO, DEBAJO + 1.2],
        {
          renglones: error ? ['no matching function', `for call to 'total'`] : ['…'],
          cuerpo: CUERPO,
          ancho: 18,
          fondo: DE_DOS,
          grosor: error ? 1 : 0.2,
          material: 'resina',
        },
        { luz: luz('error') },
      ),
    ].flatMap((uno) => [bandeja('suelo-error', 'error', [uno], { grosor: SUELO }), uno]),
    caja('ficha', 'deduce', [fx, fy, fz], [6.2, 1.2, 2.2], 'cobre', {
      ...(enElControl ? DEL_CONTROL : {}),
      luz: mira === undefined ? 0.4 : 1,
      impresos: [letra(tipo, CUERPO)],
    }),
    ...hilo(
      'va-deduce',
      'llamada',
      [
        [-7.1, alto, DETRAS],
        [-5.4, alto, DETRAS],
      ],
      pasa('deduce'),
    ),
    ...hilo(
      'va-condicion',
      'deduce',
      [
        [-5.2, SUELO, DETRAS + 3],
        [-19.4, alto, EN_MEDIO - 1.7],
      ],
      pasa('condicion'),
    ),
    ...hilo(
      'va-concepto',
      'plantilla/condicion',
      [
        [-14.4, alto, EN_MEDIO],
        [-13.1, encima, EN_MEDIO],
      ],
      pasa('objetos'),
      DEL_CONTROL,
    ),
    ...hilo(
      'va-suma',
      'concepto/objetos',
      [
        [-5.2, encima, EN_MEDIO],
        [-4.4, encima, EN_MEDIO],
      ],
      pasa('suma'),
      DEL_CONTROL,
    ),
    ...hilo(
      'va-resultado',
      'concepto/suma',
      [
        [3.6, encima, EN_MEDIO],
        [5.6, encima, EN_MEDIO],
      ],
      pasa('resultado'),
      DEL_CONTROL,
    ),
    ...hilo(
      'va-si',
      'concepto/resultado',
      [
        [13.6, encima, EN_MEDIO - 1.4],
        [16.4, SUELO, DETRAS + 4.6],
      ],
      pasa('si'),
      DEL_CONTROL,
    ),
    ...hilo(
      'va-cuerpo',
      'si',
      [
        [21, SUELO, DETRAS + 4.4],
        [21, alto, EN_MEDIO - 1.7],
      ],
      pasa('cuerpo'),
    ),
    ...hilo(
      'va-no',
      'concepto/suma',
      [
        [2.2, SUELO, EN_MEDIO + 5.4],
        [2.2, alto, DEBAJO - 1.1],
      ],
      pasa('no'),
    ),
    ...hilo(
      'va-error',
      'no',
      [
        [3.7, alto, DEBAJO],
        [6, SUELO + 1, DEBAJO + 0.4],
      ],
      error,
    ),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
