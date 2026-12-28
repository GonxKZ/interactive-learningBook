/**
 * El mismo programa tres veces, de izquierda a derecha: los archivos en una mesa, los procesos en sus cajas y las dos
 * máquinas. Al fondo está siempre lo que mueve las partículas, y delante, lo que las pinta. Los hilos de colores llevan de
 * cada archivo a lo que queda de él en marcha, y de cada proceso a la máquina en la que está.
 *
 * En marcha, los nombres son los que da el núcleo. Mundo y Fuerzas ya no tienen el suyo, y solo se les conoce por el color.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel, enElCuadro, plancha } from '#dominio/montaje/cuadro.ts';
import type { Cuadro } from '#dominio/montaje/cuadro.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Por dónde va la historia. En cada vista aparece lo suyo cuando se llega a ella. */
const PASOS = ['mundo', 'fuerzas', 'proceso', 'tuberia', 'dibujo', 'sala', 'todo'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  readonly va: Paso;
}
export const REPOSO: Estado = { va: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  'la-misma-flecha': PASOS.slice(0, -1).map((va) => ({ va })),
}) satisfies EstadoDelPaso<Estado>;

/** Cada archivo tiene su color en las tres vistas. */
const COLOR = {
  mundo: ['oro', 0],
  fuerzas: ['laca', 0.35],
  guardar: ['cobre', 0.35],
  dibujo: ['carton', -0.45],
} as const satisfies Readonly<Record<string, readonly [Material, number]>>;
type Archivo = keyof typeof COLOR;

/* — En el código ——————————————————————————————————————————————————————————————————————— */

/** Unas líneas de cada uno, de `ejemplos/arquitecturas-de-software/vistas`. */
export const CODIGO: Readonly<Record<Archivo, readonly string[]>> = {
  guardar: [
    '#include <thread>',
    '#include "mundo.hpp"',
    '',
    'std::jthread guardar(',
    '    const Mundo& mundo);',
  ],
  mundo: [
    '#include "fuerzas.hpp"',
    '',
    'struct Mundo {',
    '    std::vector<Vec> p;',
    '    void paso();',
    '};',
  ],
  fuerzas: ['struct Vec {', '    float x, y;', '};', 'Vec fuerza(Vec a, Vec b);'],
  dibujo: [
    'int main() {',
    '    …',
    '    float x, y;',
    '    int puntos = 0;',
    '    while (std::cin >> x >> y)',
    '        ++puntos;',
  ],
};
const HOJA = { ancho: 6.6, alto: 7.8, grados: 20 } as const;
const LETRA = 0.36;
/** Lo que avanza una letra de esas. */
const PASO = LETRA * 0.62;
const FICHAS: Readonly<Record<Archivo, Cuadro>> = {
  guardar: apoyado([-25, 0, -2.8], HOJA),
  mundo: apoyado([-17, 0, -2.8], HOJA),
  fuerzas: apoyado([-9, 0, -2.8], HOJA),
  dibujo: apoyado([-17, 0, 6.1], HOJA),
};
const PESTANA = { alto: 2.1, cuerpo: 1.5 } as const;
/** El renglón de una ficha: desde el centro, hacia abajo. */
const renglonDe = (cual: number): number => -HOJA.alto / 2 + PESTANA.alto + 0.7 + cual * 0.86;

function archivo(cual: Archivo, luz: number): readonly Solido[] {
  const cuadro = FICHAS[cual];
  const [material, tono] = COLOR[cual];
  const pieza = `codigo/${cual}`;
  const giro: V3 = [cuadro.grados, 0, 0];
  return [
    plancha(`hoja/${cual}`, pieza, cuadro, 0.2, 'papel', { tono: 0.35 }),
    caja(
      `pestana/${cual}`,
      pieza,
      enElCuadro(cuadro, 0, (PESTANA.alto - HOJA.alto) / 2, 0.2),
      [HOJA.ancho, 0.3, PESTANA.alto],
      material,
      { tono, giro, luz, impresos: [letra(cual, PESTANA.cuerpo)] },
    ),
    ...CODIGO[cual].flatMap((linea, i) => {
      const texto = linea.trim();
      if (texto === '') return [];
      const [sangria, ancho] = [(linea.length - linea.trimStart().length) * PASO * 0.4, texto.length * PASO];
      return [
        caja(
          `linea/${cual}/${String(i)}`,
          pieza,
          enElCuadro(cuadro, -HOJA.ancho / 2 + 0.2 + sangria + ancho / 2, renglonDe(i), 0.2),
          [ancho + 0.1, 0.06, 0.6],
          'papel',
          { tono: -0.12, giro, impresos: [letra(texto, LETRA)] },
        ),
      ];
    }),
  ];
}

/** Del `#include` de uno a la ficha del otro. */
const incluye = (de: Archivo, a: Archivo, luz: number): readonly Solido[] => {
  const cual = CODIGO[de].findIndex((linea) => linea.includes(`"${a}.hpp"`));
  const largo = (CODIGO[de][cual]?.length ?? 0) * PASO;
  return flecha(
    `incluye/${de}`,
    `codigo/${de}`,
    enElCuadro(FICHAS[de], -HOJA.ancho / 2 + 0.3 + largo, renglonDe(cual), 0.3),
    enElCuadro(FICHAS[a], -HOJA.ancho / 2 - 0.1, (PESTANA.alto - HOJA.alto) / 2, 0.4),
    { radio: 0.1, arco: 0.7, material: 'resina' },
    { luz },
  );
};

/* — En marcha ————————————————————————————————————————————————————————————————————————— */

/** Donde están las tres partículas al empezar, que es lo que copia y guarda el otro hilo, y después de un paso. */
export const POSICIONES = {
  copia: ['1 1', '1.5 1', '4 4'],
  p: ['0.99375 1', '1.50625 1', '4 4'],
} as const;

const EN_MARCHA = 3.4;
const ANCHO = 16.4;
/** Lo que llega de atrás adelante cada cosa. */
const FONDO = { particulas: [-10.6, -1.1], nucleo: [-0.9, 2.1], dibujo: [2.3, 6.8] } as const;
const centro = ([atras, delante]: readonly [number, number]): number => (atras + delante) / 2;
/** Lo alto que es el núcleo, y la pared que da a él. La tubería se apoya en los tres. */
const NUCLEO = 0.8;
/** Los dos hilos del proceso, uno detrás de otro, y lo que hay en su memoria. */
const FILA = { guardar: -9.05, particulas: -6.35, copia: -4.2, p: -2.5 } as const;

/** Una caja abierta por arriba. Lo que hay dentro no lo ve nadie desde fuera. */
function proceso(id: 'particulas' | 'dibujo'): readonly Solido[] {
  const pieza = `marcha/${id}`;
  const [atras, delante] = FONDO[id];
  const [alto, pared, z] = [1.3, 0.3, centro(FONDO[id])];
  const lado = (cual: string, en: V3, mide: V3): Solido =>
    caja(`${id}/${cual}`, pieza, en, mide, 'aluminio', { tono: -0.25 });
  return [
    caja(id, pieza, [EN_MARCHA, 0, z], [ANCHO, 0.25, delante - atras], 'resina', { tono: 0.35 }),
    lado('fondo', [EN_MARCHA, 0, atras + pared / 2], [ANCHO, id === 'dibujo' ? NUCLEO : alto, pared]),
    lado('frente', [EN_MARCHA, 0, delante - pared / 2], [ANCHO, NUCLEO, pared]),
    lado('izquierda', [EN_MARCHA - (ANCHO - pared) / 2, 0, z], [pared, alto, delante - atras - 2 * pared]),
    lado('derecha', [EN_MARCHA + (ANCHO - pared) / 2, 0, z], [pared, alto, delante - atras - 2 * pared]),
  ];
}

const bloque = (
  id: string,
  pieza: string,
  [derecha, sube, z]: V3,
  mide: V3,
  [material, tono]: readonly [Material, number],
  [texto, cuerpo, corrido = 0]: readonly [texto: string, cuerpo: number, corrido?: number],
  mas: Mas = {},
): Solido =>
  caja(id, pieza, [EN_MARCHA + derecha, 0.25 + sube, z], mide, material, {
    tono,
    impresos: texto === '' ? [] : [letra(texto, cuerpo, [corrido, 0])],
    ...mas,
  });

function particulas(dentro: boolean, luz: number): readonly Solido[] {
  const pieza = 'marcha/particulas';
  const hebra = (id: string, z: number): Solido => ({
    id: `hebra/${id}`,
    pieza,
    forma: 'hilo',
    en: [EN_MARCHA - 7.7, 0.8, z],
    hasta: [EN_MARCHA + 7.7, 0.8, z],
    radio: 0.14,
    material: 'aluminio',
    luz,
  });
  const enMemoria = (cual: 'copia' | 'p'): readonly Solido[] => [
    bloque(`memoria/${cual}`, pieza, [-6.2, 0, FILA[cual]], [2.9, 0.4, 1.5], ['papel', -0.2], [cual, 0.85]),
    ...POSICIONES[cual].map((texto, i) =>
      bloque(
        `memoria/${cual}/${String(i)}`,
        pieza,
        [-2.6 + i * 4.2, 0, FILA[cual]],
        [4.05, 0.4, 1.5],
        ['papel', 0.3],
        [texto, 0.7],
      ),
    ),
  ];
  return [
    ...proceso('particulas'),
    ...(dentro
      ? [
          hebra('guardar', FILA.guardar),
          hebra('particulas', FILA.particulas),
          bloque('bloque/guardar', pieza, [-2.2, 0, FILA.guardar], [10.4, 1.1, 2.4], COLOR.guardar, [
            'guardar',
            1.95,
            0.9,
          ]),
          bloque(
            'bloque/particulas',
            pieza,
            [0, 0, FILA.particulas],
            [14.8, 1.1, 2.5],
            ['aluminio', 0.6],
            ['particulas', 1.8, 1.65],
          ),
          // Lo que queda de los dos archivos: su código, dentro del bucle del hilo principal. El nombre no.
          bloque('resto/mundo', pieza, [-5.8, 1.1, FILA.particulas], [2.9, 0.12, 2.1], COLOR.mundo, ['', 1]),
          bloque(
            'resto/fuerzas',
            pieza,
            [-6.3, 1.22, FILA.particulas],
            [1.6, 0.12, 1.3],
            COLOR.fuerzas,
            ['', 1],
            {
              luz,
            },
          ),
          ...enMemoria('copia'),
          ...enMemoria('p'),
        ]
      : []),
  ];
}

/** Por el núcleo, que es lo que hay entre dos procesos. Lo que se escribe a un lado sale por el otro en el mismo orden. */
function tuberia(abierta: boolean, luz: number): readonly Solido[] {
  const pieza = 'marcha/tuberia';
  const [atras, delante] = FONDO.nucleo;
  const z = centro(FONDO.nucleo);
  const [derecha, largo] = [4.4, delante - atras + 0.9];
  const lado = (id: string, x: number): Solido =>
    caja(`canal/${id}`, pieza, [EN_MARCHA + derecha + x, NUCLEO + 0.15, z], [0.25, 0.4, largo], 'aluminio');
  return [
    caja('nucleo', 'marcha', [EN_MARCHA, 0, z], [ANCHO, NUCLEO, delante - atras], 'resina', {
      tono: -0.1,
      impresos: [letra('núcleo', 1.9, [-3.8, 0], { tinta: 'claro' })],
    }),
    ...(abierta
      ? [
          caja('canal', pieza, [EN_MARCHA + derecha, NUCLEO, z], [6.4, 0.15, largo], 'aluminio', {
            tono: 0.1,
          }),
          lado('izquierda', -3.1),
          lado('derecha', 3.1),
          ...POSICIONES.p.map((texto, i) =>
            caja(
              `canal/${String(i)}`,
              pieza,
              [EN_MARCHA + derecha, NUCLEO + 0.15, z + 1.25 - i * 1.25],
              [5.7, 0.3, 1.1],
              'papel',
              { tono: 0.3, luz, impresos: [letra(texto, 0.95)] },
            ),
          ),
        ]
      : []),
  ];
}

const elDibujo = (ha: boolean, luz: number): readonly Solido[] => {
  const z = centro(FONDO.dibujo);
  return [
    ...proceso('dibujo'),
    bloque('bloque/dibujo', 'marcha/dibujo', [-3.9, 0, z], [7.6, 1.1, 2.8], COLOR.dibujo, ['dibujo', 1.95]),
    ...(ha
      ? [
          bloque('puntos', 'marcha/dibujo', [4, 0, z], [7.5, 0.5, 2.6], ['papel', 0.3], ['3 puntos', 1.45], {
            luz,
          }),
        ]
      : []),
  ];
};

/* — En las máquinas ———————————————————————————————————————————————————————————————————— */

const EN_LAS_MAQUINAS = 20.8;

function portatil(enOtraMaquina: boolean): readonly Solido[] {
  const pieza = 'maquinas/portatil';
  const [x, z] = [EN_LAS_MAQUINAS - 1, -6];
  const [ancho, fondo] = [10.6, 6.6];
  const tapa = apoyado([x, 0.5, z - fondo / 2 + 0.2], { ancho, alto: 6.2, grados: 72 });
  return [
    caja('portatil', pieza, [x, 0, z], [ancho, 0.5, fondo], 'aluminio', { tono: 0.1 }),
    {
      ...caja('portatil/teclas', pieza, [x - 4.29, 0.5, z - 2.2], [0.64, 0.14, 0.64], 'plastico', {
        tono: -0.2,
      }),
      copias: { cuantas: [12, 1, 4], paso: [0.78, 0, 0.78] },
    },
    caja('portatil/raton', pieza, [x, 0.5, z + 2.1], [3.2, 0.05, 1.7], 'aluminio', { tono: -0.25 }),
    // Lo que guarda el otro hilo.
    caja('portatil/partida', pieza, [x - 3.4, 0.5, z + 2.1], [3.2, 0.08, 1.7], 'papel', {
      tono: 0.3,
      impresos: [letra('partida.txt', 0.42, [0, -0.5]), letra('1 1 · 1.5 1 · 4 4', 0.28, [0, 0.35])],
    }),
    plancha('portatil/tapa', pieza, tapa, 0.3, 'aluminio', { tono: 0.1 }),
    caja('portatil/pantalla', pieza, enElCuadro(tapa, 0, 0, 0.3), [ancho - 0.6, 0.06, 5.6], 'resina', {
      giro: [tapa.grados, 0, 0],
      impresos: enOtraMaquina
        ? [
            letra('$ ssh sala', 1.4, [-0.4, -1.1], { tinta: 'claro' }),
            letra('  ./dibujo', 1.4, [-0.4, 0.95], { tinta: 'claro' }),
          ]
        : [],
    }),
  ];
}

/** El ordenador de la sala, con su pantalla grande. */
function sala(pintada: boolean, luz: number): readonly Solido[] {
  const pieza = 'maquinas/sala';
  const x = EN_LAS_MAQUINAS - 1.4;
  const pantalla = apoyado([x, 0.9, 5.8], { ancho: 11.4, alto: 6.2, grados: 64 });
  /** Lo que ocupa una unidad del mundo en la pantalla, y el punto del mundo que cae en el centro. */
  const [unidad, [cx, cy]] = [1.3, [2.6, 2.5]];
  return [
    caja('sala/pie', pieza, [x, 0, 5.3], [5, 0.9, 2.2], 'resina', { tono: 0.2 }),
    plancha('sala/marco', pieza, pantalla, 0.4, 'resina', { tono: 0 }),
    caja(
      'sala/pantalla',
      pieza,
      enElCuadro(pantalla, 0, 0, 0.4),
      [pantalla.ancho - 0.6, 0.08, pantalla.alto - 0.6],
      'papel',
      {
        giro: [pantalla.grados, 0, 0],
        tono: pintada ? 0.5 : -0.8,
      },
    ),
    ...(pintada
      ? POSICIONES.p.map((texto, i): Solido => {
          const [a = 0, b = 0] = texto.split(' ').map(Number);
          return {
            id: `sala/punto/${String(i)}`,
            pieza,
            forma: 'cilindro',
            en: enElCuadro(pantalla, (a - cx) * unidad, (cy - b) * unidad, 0.48),
            mide: [0.62, 0.2, 0.62],
            giro: [pantalla.grados, 0, 0],
            material: 'carton',
            tono: -0.5,
            luz,
          };
        })
      : []),
    caja('sala/ordenador', pieza, [EN_LAS_MAQUINAS + 6, 0, 4.6], [3, 1.3, 4], 'resina', { tono: 0.15 }),
  ];
}

/** De una máquina a otra, la misma tubería que en marcha: la bandeja, sus dos lados y las tres tarjetas. */
function cable(tendido: boolean, luz: number): readonly Solido[] {
  if (!tendido) return [];
  const pieza = 'maquinas/sala';
  // Del costado del portátil al ordenador de la sala.
  const [atras, delante] = [-8.4, 2.6];
  const [x, z, largo] = [EN_LAS_MAQUINAS + 6.05, (atras + delante) / 2, delante - atras];
  const lado = (id: string, corre: number): Solido =>
    caja(`cable/${id}`, pieza, [x + corre, 0.15, z], [0.2, 0.4, largo], 'aluminio');
  return [
    caja('cable', pieza, [x, 0, z], [3.5, 0.15, largo], 'aluminio', { tono: 0.1 }),
    lado('izquierda', -1.65),
    lado('derecha', 1.65),
    // Lo que dicen se lee en la tubería. Aquí, más estrecha, no cabría la letra.
    ...POSICIONES.p.map((_, i) =>
      caja(`cable/${String(i)}`, pieza, [x, 0.15, z + 2.9 - i * 2.9], [2.95, 0.3, 1.2], 'papel', {
        tono: 0.3,
        luz,
      }),
    ),
  ];
}

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

export function montaje({ va }: Estado): Montaje {
  const ya = (cual: Paso): boolean => PASOS.indexOf(va) >= PASOS.indexOf(cual);
  const luz = (cual: Paso, cuanta = 0.45): number => (va === cual ? cuanta : 0);
  /** De lo que hay en una vista a lo que queda de ello en la siguiente. */
  const seConvierte = (id: string, de: Archivo, desde: V3, hasta: V3, arco: number, cuando: Paso): Solido => {
    const [material, tono] = COLOR[de];
    return {
      id: `hilo/${id}`,
      forma: 'hilo',
      en: desde,
      // Sin tender mide un centésimo, porque un hilo sin largo no tiene dirección.
      hasta: ya(cuando) ? hasta : [desde[0], desde[1] + 0.01, desde[2]],
      radio: ya(cuando) ? 0.13 : 0.001,
      arco: ya(cuando) ? arco : 0,
      material,
      tono,
      luz: luz(cuando, 0.5),
    };
  };
  const pestanaDe = (cual: Archivo): V3 =>
    enElCuadro(FICHAS[cual], HOJA.ancho / 2 - 0.3, -HOJA.alto / 2 + 0.3, 0.5);
  const tablero = (pieza: string, x: number, ancho: number, titulo: string): readonly Solido[] => [
    caja(`tablero/${pieza}`, pieza, [x, -0.3, -1.7], [ancho, 0.3, 18.4], 'oxido', { tono: -0.25 }),
    cartel(`titulo/${pieza}`, pieza, [x, -0.3, 10.6], { renglones: [titulo], cuerpo: 1.95 }),
  ];
  const solidos: readonly Solido[] = [
    ...tablero('codigo', -17, 23.8, 'código'),
    ...tablero('marcha', EN_MARCHA, 17.2, 'en marcha'),
    ...tablero('maquinas', EN_LAS_MAQUINAS, 15.8, 'máquinas'),
    ...archivo('guardar', 0),
    ...archivo('mundo', luz('mundo')),
    ...archivo('fuerzas', luz('fuerzas', 0.85)),
    ...archivo('dibujo', 0),
    ...incluye('guardar', 'mundo', 0),
    ...incluye('mundo', 'fuerzas', luz('mundo', 0.8)),
    ...particulas(ya('proceso'), luz('proceso', 0.85)),
    ...tuberia(ya('tuberia'), luz('tuberia')),
    ...elDibujo(ya('dibujo'), luz('dibujo')),
    ...portatil(ya('sala')),
    ...sala(ya('sala'), luz('sala')),
    ...cable(ya('sala'), luz('sala', 0.8)),
    seConvierte(
      'guardar',
      'guardar',
      pestanaDe('guardar'),
      [EN_MARCHA - 6.7, 1.4, FILA.guardar],
      5,
      'proceso',
    ),
    seConvierte(
      'mundo',
      'mundo',
      pestanaDe('mundo'),
      [EN_MARCHA - 4.6, 1.5, FILA.particulas],
      3.8,
      'proceso',
    ),
    seConvierte(
      'fuerzas',
      'fuerzas',
      pestanaDe('fuerzas'),
      [EN_MARCHA - 6.1, 1.6, FILA.particulas],
      1.8,
      'proceso',
    ),
    seConvierte(
      'dibujo',
      'dibujo',
      pestanaDe('dibujo'),
      [EN_MARCHA - 7.2, 1.4, centro(FONDO.dibujo)],
      2,
      'dibujo',
    ),
    seConvierte(
      'a-la-sala',
      'dibujo',
      [EN_MARCHA + 7.4, 0.8, centro(FONDO.dibujo)],
      [EN_LAS_MAQUINAS - 7, 3.4, 4.6],
      1.6,
      'sala',
    ),
    seConvierte(
      'al-portatil',
      'mundo',
      [EN_MARCHA + 7.2, 1.4, FILA.particulas],
      [EN_LAS_MAQUINAS - 6.2, 0.6, -6.4],
      2.4,
      'sala',
    ),
  ];
  return conCamara(solidos, { grados: -4, altura: 50 });
}
