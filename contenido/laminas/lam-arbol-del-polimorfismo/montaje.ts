/**
 * El árbol baja por escalones, y al pie de cada hoja están sus funciones: una tablilla por cada código que hay escrito, con
 * una repisa delante para lo que se le da. Contar códigos es contar tablillas, y solo la sobrecarga tiene dos.
 *
 * Son las cuatro funciones del programa del capítulo. En el otro recorrido, las dos hojas de la derecha enseñan lo mismo
 * con una suma de un entero y un `double`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const HOJAS = [
  'universal/parametrico',
  'universal/inclusion',
  'ad-hoc/sobrecarga',
  'ad-hoc/coercion',
] as const;
type Hoja = (typeof HOJAS)[number];

export interface Estado {
  /** Las hojas a cuyas funciones se les ha dado ya algo. */
  readonly llamadas: readonly Hoja[];
  readonly ejemplo: 'programa' | 'suma';
  readonly luz: readonly string[];
}

export const REPOSO: Estado = { llamadas: HOJAS, ejemplo: 'programa', luz: [] };
const CON_LA_SUMA: Estado = { llamadas: [], ejemplo: 'suma', luz: ['suma'] };

export const estadoDelPaso = pasosDe<Estado>({
  'cuantos-codigos': HOJAS.map((hoja, i): Estado => ({
    ...REPOSO,
    llamadas: HOJAS.slice(0, i + 1),
    luz: [hoja],
  })),
  'una-suma': [
    CON_LA_SUMA,
    { ...CON_LA_SUMA, luz: ['ad-hoc/sobrecarga'] },
    { ...CON_LA_SUMA, llamadas: ['ad-hoc/coercion'], luz: ['ad-hoc/coercion'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const COLUMNA = 9.7;
const X: Readonly<Record<Hoja, number>> = {
  'universal/parametrico': -1.5 * COLUMNA,
  'universal/inclusion': -0.5 * COLUMNA,
  'ad-hoc/sobrecarga': 0.5 * COLUMNA,
  'ad-hoc/coercion': 1.5 * COLUMNA,
};
const RAMAS = {
  universal: { x: -COLUMNA, nombre: 'universal' },
  'ad-hoc': { x: COLUMNA, nombre: 'ad hoc' },
} as const;
const NOMBRES: Readonly<Record<Hoja, string>> = {
  'universal/parametrico': 'paramétrico',
  'universal/inclusion': 'de inclusión',
  'ad-hoc/sobrecarga': 'sobrecarga',
  'ad-hoc/coercion': 'coerción',
};
/** Los tres escalones, del tronco a las hojas. */
const NIVEL = { tronco: { y: 2, z: -9.6 }, rama: { y: 1.3, z: -6 }, hoja: { y: 0.6, z: -2.4 } } as const;

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 0.9 : 0);

/** Un letrero encima de su escalón. */
const letrero = (
  id: string,
  [x, y, z]: V3,
  texto: string,
  { cuerpo, ancho }: { cuerpo: number; ancho: number },
  mas: Mas,
): readonly Solido[] => [
  caja(`${id}/escalon`, id, [x, 0, z], [ancho, y, 2.3], 'carton', { ...mas, luz: 0 }),
  tarjeta(
    `${id}/letrero`,
    id,
    [x, y, z],
    { renglones: [texto], cuerpo, ancho: ancho - 0.4, fondo: 2, grosor: 0.25, letra: 'interfaz' },
    mas,
  ),
];

const rama = (id: string, de: V3, a: V3, mas: Mas): Solido => ({
  id: `${id}/rama`,
  pieza: id,
  forma: 'hilo',
  en: de,
  hasta: a,
  radio: 0.16,
  arco: 0.25,
  material: 'cobre',
  ...mas,
});

function arbol(estado: Estado): readonly Solido[] {
  const { tronco, rama: medio, hoja: abajo } = NIVEL;
  const ALTO = 0.25;
  const DEL_TRONCO: Mas = { aparte: [0, 1.6, -2.6], turno: 0 };
  return [
    ...letrero(
      'polimorfismo',
      [0, tronco.y, tronco.z],
      'polimorfismo',
      { cuerpo: 1.4, ancho: 12.4 },
      {
        luz: enciende(estado, 'polimorfismo'),
        ...DEL_TRONCO,
      },
    ),
    ...(['universal', 'ad-hoc'] as const).flatMap((id): readonly Solido[] => {
      const { x, nombre } = RAMAS[id];
      const mas: Mas = { aparte: [x / 8, 1.1, -1.6], turno: 0.15, luz: enciende(estado, id) };
      return [
        ...letrero(id, [x, medio.y, medio.z], nombre, { cuerpo: 1.35, ancho: 10.4 }, mas),
        rama(id, [Math.sign(x) * 4, tronco.y + ALTO, tronco.z + 1], [x, medio.y + ALTO, medio.z - 1.05], mas),
      ];
    }),
    ...HOJAS.flatMap((id): readonly Solido[] => {
      const madre = id.startsWith('universal') ? RAMAS.universal : RAMAS['ad-hoc'];
      const mas: Mas = { aparte: [X[id] / 8, 0.6, -0.6], turno: 0.3, luz: enciende(estado, id) };
      return [
        ...letrero(id, [X[id], abajo.y, abajo.z], NOMBRES[id], { cuerpo: 1.1, ancho: COLUMNA - 0.7 }, mas),
        rama(
          id,
          [madre.x + (X[id] - madre.x) * 0.5, medio.y + ALTO, medio.z + 1],
          [X[id], abajo.y + ALTO, abajo.z - 1.05],
          mas,
        ),
      ];
    }),
  ];
}

interface Codigo {
  readonly renglones: readonly [string, string];
  /** Lo que se le da. Los que van juntos son cosas de tipos distintos para el mismo código. */
  readonly recibe: readonly string[];
}

const DEL_PROGRAMA: Readonly<Record<Hoja, readonly Codigo[]>> = {
  'universal/parametrico': [{ renglones: ['segundo', '(T, T)'], recibe: ['2', "'b'"] }],
  'universal/inclusion': [{ renglones: ['dos_veces', '(Animal)'], recibe: ['Perro'] }],
  'ad-hoc/sobrecarga': [
    { renglones: ['nombre', '(int)'], recibe: ['7'] },
    { renglones: ['nombre', '(char const*)'], recibe: ['"siete"'] },
  ],
  'ad-hoc/coercion': [{ renglones: ['mitad', '(double)'], recibe: ['7', '7.0'] }],
};
const DE_LA_SUMA: Readonly<Partial<Record<Hoja, readonly Codigo[]>>> = {
  'ad-hoc/sobrecarga': [
    { renglones: ['+', '(int, int)'], recibe: [] },
    { renglones: ['+', '(double, double)'], recibe: [] },
  ],
  'ad-hoc/coercion': [{ renglones: ['de int', 'a double'], recibe: ['3', '3.0'] }],
};

const TABLILLA = { ancho: COLUMNA - 0.7, fondo: 2.9, z: 1.2 } as const;
const REPISA = { fondo: 2, alto: 0.3 } as const;
const PUESTO = TABLILLA.fondo + REPISA.fondo + 0.5;

function funciones(estado: Estado): readonly Solido[] {
  const { llamadas, ejemplo } = estado;
  return HOJAS.flatMap((hoja) => {
    const x = X[hoja];
    const codigos = (ejemplo === 'suma' ? DE_LA_SUMA[hoja] : undefined) ?? DEL_PROGRAMA[hoja];
    const luz = enciende(estado, hoja);
    return codigos.flatMap(({ renglones: [nombre, pide], recibe }, i): readonly Solido[] => {
      const z = TABLILLA.z + i * PUESTO;
      const enRepisa = z + (TABLILLA.fondo + REPISA.fondo) / 2 + 0.1;
      const mas: Mas = { aparte: [x / 8, 0, 0.9 + i], turno: 0.45 };
      const id = `${hoja}/codigo-${String(i)}`;
      const lugar = (cual: number): number => x + (cual - (recibe.length - 1) / 2) * 4.2;
      const convierte = hoja === 'ad-hoc/coercion';
      return [
        caja(id, hoja, [x, 0, z], [TABLILLA.ancho, 0.9, TABLILLA.fondo], 'papel', {
          luz,
          impresos: [letra(nombre, 1.1, [0, -0.68]), letra(pide, 1.02, [0, 0.72])],
          ...mas,
        }),
        caja(`${id}/repisa`, hoja, [x, 0, enRepisa], [TABLILLA.ancho, REPISA.alto, REPISA.fondo], 'carton', {
          tono: -0.4,
          ...mas,
        }),
        ...(llamadas.includes(hoja)
          ? [
              ...recibe.map((texto, cual): Solido =>
                caja(
                  `${id}/recibe-${String(cual)}`,
                  hoja,
                  [lugar(cual), REPISA.alto, enRepisa],
                  [Math.max(2.4, texto.length * 0.7 + 0.8), 0.8, 1.7],
                  // El argumento que se cambia y lo que sale de él no son del mismo material.
                  convierte && cual === 1 ? 'oro' : cual === 1 ? 'ceramica' : 'resina',
                  { luz: luz * 0.6, impresos: [letra(texto, 1.1)], ...mas },
                ),
              ),
              ...(convierte
                ? flecha(
                    `${id}/cambia`,
                    hoja,
                    [lugar(0) + 1.2, REPISA.alto + 0.6, enRepisa],
                    [lugar(1) - 1.25, REPISA.alto + 0.6, enRepisa],
                    { arco: 0.3 },
                    { luz: Math.max(0.3, luz), ...mas },
                  )
                : []),
            ]
          : []),
      ];
    });
  });
}

const SUMA: V3 = [X['ad-hoc/coercion'], 0, 8.4];

/** La suma está al alcance de las dos ramas. Cuando el 3 se convierte, cambia también aquí. */
function suma(estado: Estado): readonly Solido[] {
  const convertido = estado.ejemplo === 'suma' && estado.llamadas.includes('ad-hoc/coercion');
  const luz = enciende(estado, 'suma');
  const mas: Mas = { aparte: [1.6, 0, 3], turno: 0.6 };
  const [x, y, z] = SUMA;
  return [
    caja('suma', 'suma', [x, y, z], [TABLILLA.ancho, 0.4, 2.9], 'carton', {
      tono: 0.1,
      luz: luz * 0.5,
      ...mas,
    }),
    caja('suma/izquierda', 'suma', [x - 2.8, y + 0.4, z], [2.9, 1, 2], convertido ? 'oro' : 'resina', {
      luz,
      impresos: [letra(convertido ? '3.0' : '3', 1.4)],
      ...mas,
    }),
    caja('suma/mas', 'suma', [x, y + 0.4, z], [1.8, 0.2, 2], 'papel', {
      luz,
      impresos: [letra('+', 1.5)],
      ...mas,
    }),
    caja('suma/derecha', 'suma', [x + 2.8, y + 0.4, z], [2.9, 1, 2], 'oro', {
      luz,
      impresos: [letra('4.0', 1.4)],
      ...mas,
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...arbol(estado),
  ...funciones(estado),
  ...suma(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
