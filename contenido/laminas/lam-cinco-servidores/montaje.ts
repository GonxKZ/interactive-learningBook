/**
 * Cinco mostradores iguales por delante y distintos por detrás.
 *
 * Delante hay tres jugadores, que son peones, y sus conexiones llegan a tres casillas de una franja oscura, el núcleo. De
 * ahí hacia atrás está el servidor. Un hilo es un carrete, y si duerme está tumbado. La jugada es una ficha encendida y
 * hay una en cada mostrador, en el sitio donde espera, así que comparar los cinco es buscar la luz.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { verTodo } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  /** Paso de `donde-espera-la-jugada` en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { paso: null };

export const estadoDelPaso = ((recorrido, paso) => {
  const cual = suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  );
  return { paso: suNumero(pasosDe(lamina, cual), paso) };
}) satisfies EstadoDelPaso<Estado>;

const ANCHO = 11;
const CALLE = 1.6;
const BASE = 0.4;
export const SERVIDORES = ['hilos', 'reactor', 'proactor', 'mitades', 'lider'] as const;
export type Servidor = (typeof SERVIDORES)[number];

/** El centro de un mostrador. */
const centroDe = (servidor: Servidor): number =>
  (SERVIDORES.indexOf(servidor) - (SERVIDORES.length - 1) / 2) * (ANCHO + CALLE);

/** Las tres conexiones, de izquierda a derecha. La jugada llega por la de en medio. */
const JUGADORES = [-3.2, 0, 3.2] as const;
const JUGADOR = { z: 6.4, material: 'cobre' } as const;
const NUCLEO = { z: 3, fondo: 2.6, alto: 0.7 } as const;

const caja = (
  id: string,
  pieza: IdPieza,
  en: V3,
  mide: V3,
  material: Material,
  resto: Partial<Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'impresos'>> = {},
): Solido => ({ id, pieza, forma: 'caja', en, mide, material, ...resto });

const redondo = (
  id: string,
  pieza: IdPieza,
  en: V3,
  [diametro, alto]: readonly [number, number],
  material: Material,
  resto: Partial<Pick<Solido, 'tono' | 'giro' | 'aparte' | 'turno'>> = {},
): Solido => ({ id, pieza, forma: 'cilindro', en, mide: [diametro, alto, diametro], material, ...resto });

const CARRETE = { alto: 1.9, tapa: 1.7, hilo: 1.15, canto: 0.26 } as const;

/** Un hilo del programa. De pie está trabajando o esperando a la red él solo, y tumbado, duerme. */
function carrete(id: string, pieza: IdPieza, [x, y, z]: V3, despierto: boolean): readonly Solido[] {
  // Tumbado gira alrededor de su base, así que hay que subirlo medio carrete.
  const trozo = (cual: string, desde: number, medidas: readonly [number, number], material: Material) =>
    redondo(
      `${id}-${cual}`,
      pieza,
      despierto ? [x, y + desde, z] : [x - CARRETE.alto / 2 + desde, y + CARRETE.tapa / 2, z],
      medidas,
      material,
      {
        giro: despierto ? [0, 0, 0] : [0, 0, -90],
        tono: despierto ? 0.15 : -0.1,
        // Solo se levanta el líder, para que se vea el puesto. Los demás no tienen nada debajo.
        ...(id === 'lider-hilo' ? { aparte: [0, 2.4, 0], turno: 0.5 } : { turno: 0 }),
      },
    );
  return [
    trozo('pie', 0, [CARRETE.tapa, CARRETE.canto], 'carton'),
    trozo('hilo', CARRETE.canto, [CARRETE.hilo, CARRETE.alto - 2 * CARRETE.canto], 'laca'),
    trozo('tapa', CARRETE.alto - CARRETE.canto, [CARRETE.tapa, CARRETE.canto], 'carton'),
  ];
}

/** Al despiezar va con lo que la lleva encima. */
const jugada = (
  servidor: Servidor,
  [x, y, z]: V3,
  mas: Partial<Pick<Solido, 'aparte' | 'turno'>> = {},
): Solido => ({
  id: `${servidor}-jugada`,
  forma: 'caja',
  en: [centroDe(servidor) + x, y, z],
  mide: [1.3, 0.28, 0.9],
  material: 'dato',
  luz: 1,
  ...mas,
});

/** Lo que tienen igual los cinco: la mesa, los tres jugadores, sus cables y las casillas del núcleo. */
function mostrador(servidor: Servidor): readonly Solido[] {
  const x = centroDe(servidor);
  return [
    caja(`${servidor}-mesa`, servidor, [x, 0, 0.2], [ANCHO, BASE, 15.6], 'papel', { tono: 0.2, turno: 0 }),
    caja(
      `${servidor}-nucleo`,
      servidor,
      [x, BASE, NUCLEO.z],
      [ANCHO - 0.8, NUCLEO.alto, NUCLEO.fondo],
      'estaño',
      {
        tono: -0.35,
        turno: 0,
        impresos: [{ texto: 'núcleo', en: [-3.2, 0.92], cuerpo: 0.62, tinta: 'claro' }],
      },
    ),
    ...JUGADORES.flatMap((lado, cual): readonly Solido[] => [
      caja(
        `${servidor}-casilla-${cual}`,
        servidor,
        [x + lado, BASE + NUCLEO.alto, NUCLEO.z - 0.35],
        [2, 0.12, 1.3],
        'estaño',
        { tono: 0.5, turno: 0 },
      ),
      {
        id: `${servidor}-cable-${cual}`,
        pieza: servidor,
        forma: 'hilo',
        en: [x + lado, BASE + 0.12, JUGADOR.z - 0.9],
        hasta: [x + lado, BASE + 0.25, NUCLEO.z + NUCLEO.fondo / 2],
        radio: 0.1,
        material: 'cobre',
        turno: 0,
      },
      redondo(
        `${servidor}-peon-${cual}`,
        servidor,
        [x + lado, BASE, JUGADOR.z],
        [1.7, 0.35],
        JUGADOR.material,
        {
          turno: 0,
        },
      ),
      redondo(
        `${servidor}-peon-${cual}-cuerpo`,
        servidor,
        [x + lado, BASE + 0.35, JUGADOR.z],
        [0.9, 0.9],
        JUGADOR.material,
        { turno: 0 },
      ),
      {
        id: `${servidor}-peon-${cual}-cabeza`,
        pieza: servidor,
        forma: 'esfera',
        en: [x + lado, BASE + 1.1, JUGADOR.z],
        mide: [1.05, 1.05, 1.05],
        material: JUGADOR.material,
        tono: 0.2,
        turno: 0,
      },
    ]),
  ];
}

const EN_EL_NUCLEO: V3 = [0, BASE + NUCLEO.alto + 0.12, NUCLEO.z - 0.35];

/** Un hilo por jugador, cada uno al lado de su pila. El de la jugada ya se ha levantado. */
function hilos(): readonly Solido[] {
  const x = centroDe('hilos');
  return JUGADORES.flatMap((lado, cual): readonly Solido[] => [
    ...Array.from({ length: 4 }, (_, plato) =>
      caja(
        `hilos-pila-${cual}-${plato}`,
        'hilos/pila',
        [x + lado, BASE + plato * 0.42, -4.2],
        [2.3, 0.36, 2.6],
        'resina',
        { tono: plato % 2 === 0 ? 0.25 : 0.5, aparte: [0, 0.6 * (plato + 1), 0], turno: 0.3 },
      ),
    ),
    ...carrete(`hilos-hilo-${cual}`, 'hilos', [x + lado, BASE, -0.6], cual === 1),
  ]);
}

/** Un hilo, un trozo de memoria para todos y la tabla que dice de quién es cada conexión. */
function reactor(): readonly Solido[] {
  const x = centroDe('reactor');
  return [
    ...carrete('reactor-hilo', 'reactor', [x - 1.4, BASE, -0.8], true),
    caja('reactor-trozo', 'reactor/trozo', [x + 1.7, BASE, -0.8], [2.6, 0.5, 1.5], 'vidrio', {
      aparte: [0, 1.2, 0],
      turno: 0.4,
    }),
    caja('reactor-tabla', 'reactor/tabla', [x, BASE, -4.6], [9.4, 0.4, 3], 'carton', { turno: 0.2 }),
    ...JUGADORES.map((lado, cual) =>
      caja(
        `reactor-ficha-${cual}`,
        'reactor/tabla',
        [x + lado * 0.92, BASE + 0.4, -4.6],
        [2.5, 0.25, 2.2],
        'papel',
        {
          tono: 0.5,
          aparte: [0, 1.4, 0],
          turno: 0.3,
          impresos: [{ texto: String(cual + 1), en: [0, 0], cuerpo: 1.4, letra: 'codigo' }],
        },
      ),
    ),
  ];
}

/** Un hilo, y un hueco por jugador en el que escribe el núcleo. */
function proactor(): readonly Solido[] {
  const x = centroDe('proactor');
  return [
    ...carrete('proactor-hilo', 'proactor', [x, BASE, -4.4], true),
    ...JUGADORES.map((lado, cual): Solido => ({
      id: `proactor-bufer-${cual}`,
      pieza: 'proactor/bufer',
      forma: 'vaso',
      en: [x + lado, BASE, -0.4],
      mide: [2.5, 0.9, 2.4],
      pared: 0.16,
      material: 'vidrio',
      aparte: [0, 1.4, 0],
      turno: 0.3,
    })),
    ...JUGADORES.map((lado, cual): Solido => ({
      id: `proactor-encargo-${cual}`,
      pieza: 'proactor/bufer',
      forma: 'hilo',
      en: [x + lado, BASE + NUCLEO.alto, NUCLEO.z - NUCLEO.fondo / 2],
      hasta: [x + lado, BASE + 0.9, 0.7],
      radio: 0.09,
      arco: 0.5,
      material: 'oro',
      aparte: [0, 1.4, 0],
      turno: 0.3,
    })),
  ];
}

/** El que recibe, la cola y los cuatro que contestan. */
function mitades(levantado: boolean): readonly Solido[] {
  const x = centroDe('mitades');
  return [
    ...carrete('mitades-hilo', 'mitades', [x - 3.6, BASE, -0.2], true),
    caja('mitades-cola-fondo', 'mitades/cola', [x + 1.1, BASE, -0.9], [7, 0.25, 2.2], 'carton', {
      turno: 0.2,
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `mitades-cola-barra-${lado}`,
        'mitades/cola',
        [x + 1.1, BASE + 0.25, -0.9 + lado],
        [7, 0.5, 0.2],
        'carton',
        { tono: -0.2, turno: 0.2 },
      ),
    ),
    ...[0.5, 2.4].map((lado, cual) =>
      caja(
        `mitades-mensaje-${cual}`,
        'mitades/cola',
        [x + lado, BASE + 0.25, -0.9],
        [1.3, 0.28, 0.9],
        'papel',
        {
          tono: 0.5,
          aparte: [0, 1, 0],
          turno: 0.4,
        },
      ),
    ),
    ...Array.from({ length: 4 }, (_, cual) =>
      carrete(
        `mitades-trabajador-${cual}`,
        'mitades/trabajadores',
        [x - 3.75 + cual * 2.5, BASE, -4.9],
        levantado && cual === 2,
      ),
    ).flat(),
  ];
}

/** Cuatro hilos iguales y un puesto, que puede estar vacío mientras el que lo tenía contesta. */
function lider(vacio: boolean): readonly Solido[] {
  const x = centroDe('lider');
  return [
    redondo('lider-puesto', 'lider/puesto', [x, BASE, -0.6], [2.9, 0.5], 'oro', { turno: 0.2 }),
    ...carrete('lider-hilo', 'lider', vacio ? [x + 3.6, BASE, -1.4] : [x, BASE + 0.5, -0.6], true),
    ...[-3.3, 0, 3.3].flatMap((lado, cual) =>
      carrete(`lider-seguidor-${cual}`, 'lider/seguidores', [x + lado, BASE, -5], false),
    ),
  ];
}

function solidosDe({ paso }: Estado): readonly Solido[] {
  const atiende = paso === 4;
  const puestoVacio = paso === 5;
  return [
    ...SERVIDORES.flatMap(mostrador),
    ...hilos(),
    ...reactor(),
    ...proactor(),
    ...mitades(atiende),
    ...lider(puestoVacio),
    jugada('hilos', [0, BASE + 4 * 0.42, -4.2], { aparte: [0, 2.4, 0], turno: 0.3 }),
    jugada('reactor', EN_EL_NUCLEO),
    jugada('proactor', [0, BASE + 0.16, -0.4], { aparte: [0, 1.4, 0], turno: 0.3 }),
    jugada('mitades', atiende ? [1.25, BASE, -3.2] : [4, BASE + 0.25, -0.9]),
    jugada('lider', EN_EL_NUCLEO),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: 0, altura: 42 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
