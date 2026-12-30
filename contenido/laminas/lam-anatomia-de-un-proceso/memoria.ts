/**
 * La memoria de un proceso, encima de su escalón: las instrucciones, el montón con su búfer, la biblioteca y la pila, en
 * el orden en que las encuentra quien va de las direcciones bajas a las altas.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { PROGRAMAS } from './casos.ts';
import type { Proceso } from './casos.ts';
import { DE_LA_MEMORIA, enElRenglon, enLaPila, suPieza, suyo, suyos, zDelRenglon } from './planos.ts';
import type { Dibujar } from './planos.ts';
import {
  anchoDelCodigo,
  cajon,
  cilindro,
  codigo,
  ENCIMA,
  ESCALON,
  JUNTO,
  paraQueQuepa,
  rotulo,
  siEsta,
} from './solidos.ts';

const PEGADO = { aparte: JUNTO, turno: 0.4 } as const;
const DENTRO = { aparte: ENCIMA, turno: 0.3 } as const;

function instrucciones(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const { renglones } = PROGRAMAS[de.programa];
  const [x, ancho] = plano.instrucciones;
  return [
    poner(true, (id, pieza) =>
      caja(
        id('instrucciones'),
        pieza('memoria/instrucciones'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 0.5, DE_LA_MEMORIA.fondo],
        'papel',
        {
          ...PEGADO,
          tono: 0.3,
          impresos: renglones.map((texto, i) => codigo(texto, 1.25 * plano.letra, [-0.35, zDelRenglon(i)])),
        },
      ),
    ),
    poner(de.renglon !== null, (id, pieza) =>
      caja(
        id('por-donde-va'),
        pieza('memoria/instrucciones'),
        enElRenglon(plano, de.renglon ?? 0),
        [0.5, 0.25, 1.1],
        'cobre',
        PEGADO,
      ),
    ),
  ];
}

/** Lo que se lee en el sitio del montón mientras no hay montón. */
const SIN_MONTON = { vacio: 'sin pedir', apuntado: '34 páginas', pedido: '' } as const;
function monton(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.monton;
  const pedido = de.monton === 'pedido';
  const dentro = ancho - 0.6;
  const nombre = rotulo('montón', 1.3 * plano.letra, [0, 2.15]);
  return [
    // El sitio: antes de pedirlo no hay nada, y al pedirlo el núcleo solo apunta que es suyo.
    poner(!pedido, (id, pieza) =>
      caja(
        id('sitio-del-monton'),
        pieza('memoria/monton'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, de.monton === 'vacio' ? 0.08 : 0.3, DE_LA_MEMORIA.fondo],
        'carton',
        {
          ...PEGADO,
          tono: de.monton === 'vacio' ? -0.3 : 0.2,
          impresos: [rotulo(SIN_MONTON[de.monton], 1.3 * plano.letra, [0, -0.4]), nombre],
        },
      ),
    ),
    ...suyos(dibujar, 'memoria')(pedido, (id, pieza) =>
      cajon(
        id('monton'),
        pieza('memoria/monton'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 0.8, DE_LA_MEMORIA.fondo],
        'carton',
        { ...PEGADO, tono: 0.2 },
      ),
    ),
    poner(pedido, (id, pieza) =>
      caja(
        id('nombre-del-monton'),
        pieza('memoria/monton'),
        [x, ESCALON + 0.12, DE_LA_MEMORIA.z + 2.15],
        [dentro, 0.55, 1.5],
        'carton',
        { ...PEGADO, tono: 0.4, impresos: [{ ...nombre, en: [0, 0] }] },
      ),
    ),
    ...bufer(dibujar, x, dentro),
  ];
}

function bufer(dibujar: Dibujar, x: number, dentro: number): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const { caben, hay } = de.bufer ?? { caben: 1, hay: 0 };
  const lleno = Math.max(0.05, ((dentro - 0.5) * hay) / caben);
  const cuenta = `${String(hay)} de ${String(caben)}`;
  return [
    ...suyos(dibujar, 'memoria')(de.bufer !== null, (id, pieza) =>
      cajon(
        id('bufer'),
        pieza('memoria/monton/bufer'),
        [x, ESCALON + 0.2, -10.55],
        [dentro, 0.7, 2.4],
        'resina',
        DENTRO,
      ),
    ),
    // Hasta dónde está lleno.
    poner(de.bufer !== null, (id, pieza) =>
      caja(
        id('lleno'),
        pieza('memoria/monton/bufer'),
        [x - (dentro - 0.5) / 2 + lleno / 2, ESCALON + 0.4, -10.55],
        [lleno, 0.2, 1.95],
        'dato',
        { ...DENTRO, luz: 0.7 },
      ),
    ),
    poner(de.bufer !== null, (id, pieza) =>
      caja(
        id('cuenta-del-bufer'),
        pieza('memoria/monton/bufer'),
        [x, ESCALON + 0.2, -8.45],
        [dentro, 0.55, 1.55],
        'papel',
        {
          ...DENTRO,
          tono: 0.35,
          impresos: [
            rotulo('búfer', 1.25 * plano.letra, [-dentro / 2 + 1.55 * plano.letra, 0]),
            codigo(cuenta, paraQueQuepa(cuenta, dentro - 3.2 * plano.letra, 1.1), [1.45 * plano.letra, 0]),
          ],
        },
      ),
    ),
  ];
}

/** A qué altura de la tarjeta está cada una de las dos maneras de vaciar el búfer. */
const CUANDO = { 'en-cada-linea': -0.75, 'al-llenarse': 0.6, 'nadie-lo-sabe': -2.2 } as const;
function biblioteca(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.biblioteca;
  const grande = plano.quien === '6';
  return [
    poner(true, (id, pieza) =>
      caja(
        id('biblioteca'),
        pieza('memoria/biblioteca'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, plano.altoDeLaBiblioteca, DE_LA_MEMORIA.fondo],
        'resina',
        {
          ...PEGADO,
          tono: 0.1,
          impresos: grande
            ? [
                rotulo('vacía el búfer', 1, [0.1, -2.2], 'claro'),
                rotulo('en cada línea', 1, [0.35, CUANDO['en-cada-linea']], 'claro'),
                rotulo('al llenarse', 1, [0.35, CUANDO['al-llenarse']], 'claro'),
                rotulo('biblioteca', 1.3, [0, 2.35], 'claro'),
              ]
            : [codigo('libc', 0.95, [0, 0], 'claro')],
        },
      ),
    ),
    poner(grande && de.vacia !== 'nadie-lo-sabe', (id, pieza) =>
      cilindro(
        id('cuando-se-vacia'),
        pieza('memoria/biblioteca'),
        [x - 2.5, ESCALON + plano.altoDeLaBiblioteca, DE_LA_MEMORIA.z + CUANDO[de.vacia]],
        [0.7, 0.4, 0.7],
        'cobre',
        DENTRO,
      ),
    ),
  ];
}

/** Las hojas que caben hasta el tope, dibujadas como una torre. */
const HOJAS = 20;
const DE_UNA_HOJA = 0.3;
/** La cara de arriba de la torre, donde se choca. */
export const arribaDeLaTorre = (dibujar: Pick<Dibujar, 'plano'>): Solido['en'] => {
  const [x, y, z] = enLaPila(dibujar.plano, 3);
  return [x, y + HOJAS * DE_UNA_HOJA, z - 1.4];
};
function pila(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.pila;
  const tope = arribaDeLaTorre(dibujar);
  return [
    poner(true, (id, pieza) =>
      caja(
        id('pila'),
        pieza('memoria/pila'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 0.2, DE_LA_MEMORIA.fondo],
        'carton',
        { ...PEGADO, tono: 0.4, impresos: [rotulo('pila', 1.3 * plano.letra, [0, 2.4])] },
      ),
    ),
    ...[0, 1, 2].map((cual) => {
      const texto = de.pila[cual] ?? '';
      return poner(texto !== '', (id, pieza) =>
        caja(
          id(`llamada-${String(cual)}`),
          pieza('memoria/pila'),
          enLaPila(plano, cual),
          [ancho - 0.4, 0.22, 2.5],
          'papel',
          {
            ...PEGADO,
            tono: 0.3 - cual * 0.15,
            // Debajo de la torre no se leerían.
            impresos: de.llena ? [] : [codigo(texto, paraQueQuepa(texto, ancho - 0.8, 1.2), [0, -0.55])],
          },
        ),
      );
    }),
    poner(de.llena, (id, pieza) => ({
      ...caja(
        id('torre'),
        pieza('memoria/pila'),
        [x, tope[1] - HOJAS * DE_UNA_HOJA, tope[2]],
        [ancho - 0.4, 0.16, 2.5],
        'papel',
        PEGADO,
      ),
      copias: { cuantas: [1, HOJAS, 1], paso: [0, DE_UNA_HOJA, 0] },
    })),
    poner(de.llena, (id, pieza) =>
      caja(id('tope-de-la-pila'), pieza('memoria/pila'), tope, [ancho, 0.3, 2.6], 'laca', {
        ...PEGADO,
        impresos: [codigo('8 MiB', 1.4, [0, 0], 'claro')],
      }),
    ),
  ];
}

/** Dónde acaba, de alto, la última hoja de la pila: ahí señala la cima. */
export const cimaDeLaPila = (plano: Dibujar['plano'], { pila, llena }: Proceso): Solido['en'] =>
  llena ? arribaDeLaTorre({ plano }) : enLaPila(plano, Math.max(0, pila.length - 1));

/** El nombre de la memoria y el del programa que tiene dentro, en el canto del escalón. */
function letreroDeLaMemoria({ plano, de }: Dibujar) {
  const cuerpo = plano.quien === '6' ? 1.25 : 1.1;
  if (!de.tiene.memoria) return [rotulo('sin memoria', cuerpo, [-plano.memoria[1] / 2 + 3.3 * cuerpo, 3.3])];
  const { nombre } = PROGRAMAS[de.programa];
  const izquierda = -plano.memoria[1] / 2 + 0.7;
  const largo = 5.1 * cuerpo;
  return [
    rotulo(`memoria del ${plano.quien}`, cuerpo, [izquierda + largo / 2, 3.3]),
    codigo(nombre, cuerpo, [izquierda + largo + 0.5 + anchoDelCodigo(nombre, cuerpo) / 2, 3.3]),
  ];
}

export function memoriaDe(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const [x, ancho] = plano.memoria;
  // El escalón del 6 se queda aunque su memoria se haya soltado. El del 7 llega y se va con ella.
  const seQueda = plano.quien === '6' || de.tiene.memoria;
  const escalon = caja(
    `escalon-${plano.quien}`,
    suPieza(plano.quien, 'memoria'),
    [x, 0, -8.3],
    [ancho, ESCALON, 8.2],
    'carton',
    { tono: -0.1, turno: 0, impresos: letreroDeLaMemoria(dibujar) },
  );
  return [
    siEsta(seQueda, escalon, dibujar.donde(escalon)),
    ...instrucciones(dibujar),
    ...monton(dibujar),
    ...biblioteca(dibujar),
    ...pila(dibujar),
  ];
}
