/**
 * Las dos NAND cruzadas, sobre una cartulina.
 *
 * Los dos cables de vuelta se cruzan, y en un dibujo plano hay que imaginar que no se tocan. Aquí uno pasa por
 * encima del otro. Los mandos son dos teclas: están hundidas cuando valen 0, que es cuando empujan.
 */
import { pasoDeNand, sr } from '#dominio/circuitos/con-memoria.ts';
import { cable, patas, puerta } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que vale cada cable, de 0 a 1. Los valores de en medio son los de una salida que no ha llegado a decidirse. */
export interface Estado {
  readonly pone: number;
  readonly quita: number;
  readonly q: number;
  readonly qBarra: number;
  /** Lo que llevan los cables de vuelta: lo que valía cada salida hace un momento, que es lo que ve la otra puerta. */
  readonly vuelveQ: number;
  readonly vuelveQBarra: number;
}

const suelto = (q: 0 | 1): Estado => ({
  pone: 1,
  quita: 1,
  q,
  qBarra: 1 - q,
  vuelveQ: q,
  vuelveQBarra: 1 - q,
});

/** Suelto y con un 0 guardado. */
export const REPOSO: Estado = suelto(0);

const RED = sr('', 'pone', 'quita');

/** Lo que tarda una puerta en contestar. */
export function unaPuertaDespues(estado: Estado): Estado {
  const bit = (valor: number) => (valor === 0 ? 0 : 1);
  const { q = 1, 'q-barra': qBarra = 1 } = pasoDeNand(RED, {
    pone: bit(estado.pone),
    quita: bit(estado.quita),
    q: bit(estado.vuelveQ),
    'q-barra': bit(estado.vuelveQBarra),
  });
  return { ...estado, q, qBarra };
}

/** Lo que tarda una salida en llegar a la puerta de enfrente. */
export const unCableDespues = (estado: Estado): Estado => ({
  ...estado,
  vuelveQ: estado.q,
  vuelveQBarra: estado.qBarra,
});

const seguido = (
  inicial: Estado,
  cambios: readonly (Partial<Estado> | 'contestan' | 'llega')[],
): readonly Estado[] =>
  cambios.reduce<readonly Estado[]>((pasos, cambio) => {
    const antes = pasos.at(-1) ?? inicial;
    if (cambio === 'contestan') return [...pasos, unaPuertaDespues(antes)];
    return [...pasos, cambio === 'llega' ? unCableDespues(antes) : { ...antes, ...cambio }];
  }, []);

/** Un estado por cada paso escrito en la lámina. */
export const PASOS = {
  poner: seguido(REPOSO, [{ pone: 0 }, 'contestan', 'llega', 'contestan', 'llega', { pone: 1 }]),
  quitar: seguido(suelto(1), [
    { quita: 0 },
    'contestan',
    'llega',
    'contestan',
    // Antes de soltar, el 0 de Q ya ha llegado a la otra puerta.
    { quita: 1, vuelveQ: 0 },
  ]),
  'soltar-los-dos': seguido({ pone: 0, quita: 0, q: 1, qBarra: 1, vuelveQ: 1, vuelveQBarra: 1 }, [
    { pone: 1, quita: 1 },
    { q: 0.5 },
    { qBarra: 0.5 },
    'llega',
  ]),
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const ARRIBA: Punto = [0, -6];
const ABAJO: Punto = [0, 6];
const ALTURA = 0.9;
const NUDO_X = 9;

const PUERTA_Q: DeQuien = { pieza: 'puerta-q', aparte: [0, 3.5, -2], turno: 0.6 };
const PUERTA_Q_BARRA: DeQuien = { pieza: 'puerta-q-barra', aparte: [0, 3.5, 2], turno: 0.6 };
const VUELTA_DE_Q: DeQuien = { pieza: 'vuelta-de-q', aparte: [0, 8, 0], turno: 0 };
const VUELTA_DE_Q_BARRA: DeQuien = { pieza: 'vuelta-de-q-barra', aparte: [0, 6, 0], turno: 0.3 };

const alto = ([x, z]: Punto): V3 => [x, ALTURA + 0.18, z];

const CARTULINA: Solido = {
  id: 'cartulina',
  forma: 'caja',
  en: [0, -0.4, 0],
  mide: [40, 0.4, 24],
  material: 'papel',
};

function mando(
  id: 'poner' | 'quitar',
  rotulo: string,
  z: number,
  vale: number,
  entra: Punto,
): readonly Solido[] {
  const quien: DeQuien = { pieza: id, aparte: [-2.5, 1.5, 0], turno: 1 };
  return [
    {
      ...quien,
      id: `${id}-caja`,
      forma: 'caja',
      en: [-16, 0, z],
      mide: [4.4, 0.9, 4.4],
      material: 'plastico',
    },
    {
      ...quien,
      id: `${id}-tecla`,
      forma: 'cilindro',
      // Hundida cuando empuja, que es con un 0.
      en: [-16, 0.25 + vale * 0.75, z],
      mide: [3, 1.1, 3],
      material: 'plastico',
      tono: 0.5,
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 1.4, letra: 'codigo' }],
    },
    ...cable(`${id}-cable`, [alto([-13.8, z]), alto(entra)], vale, quien),
  ];
}

function salida(id: 'q' | 'q-barra', rotulo: string, desde: Punto, vale: number): readonly Solido[] {
  const quien: DeQuien = { pieza: id, aparte: [2.5, 1, 0], turno: 1 };
  const z = desde[1];
  return [
    ...cable(id, [alto(desde), alto([NUDO_X, z]), alto([15, z])], vale, quien),
    {
      ...quien,
      id: `${id}-letrero`,
      forma: 'caja',
      en: [17, 0, z],
      mide: [3.6, 1.6, 3.6],
      material: 'carton',
      luz: vale,
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 1.8, letra: 'codigo' }],
    },
  ];
}

export function montaje(estado: Estado): Montaje {
  const [arriba, abajo] = [patas(ARRIBA), patas(ABAJO)];
  return {
    metros: 0.004,
    pose: { mira: [-0.5, 0.5, 0.7], distancia: 79, grados: -24, altura: 48 },
    solidos: [
      CARTULINA,
      ...mando('poner', 'S̄', arriba.arriba[1], estado.pone, arriba.arriba),
      ...mando('quitar', 'R̄', abajo.abajo[1], estado.quita, abajo.abajo),
      ...puerta('puerta-q', ARRIBA, ALTURA, estado.q, PUERTA_Q),
      ...puerta('puerta-q-barra', ABAJO, ALTURA, estado.qBarra, PUERTA_Q_BARRA),
      ...salida('q', 'Q', arriba.sale, estado.q),
      ...salida('q-barra', 'Q̄', abajo.sale, estado.qBarra),
      // El de Q pasa por encima, y el de Q̄ por debajo.
      ...cable('vuelta-de-q', [alto([NUDO_X, ARRIBA[1]]), alto(abajo.arriba)], estado.vuelveQ, VUELTA_DE_Q, {
        arco: 3.4,
      }),
      ...cable(
        'vuelta-de-q-barra',
        [alto([NUDO_X, ABAJO[1]]), alto(arriba.abajo)],
        estado.vuelveQBarra,
        VUELTA_DE_Q_BARRA,
        { arco: 0.9 },
      ),
    ],
  };
}
