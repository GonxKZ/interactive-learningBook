/**
 * La misma escena dos veces, una al lado de otra y con la misma planta. Delante están las estelas, con sus 16 bytes, y
 * detrás de cada una, el trozo de memoria que le corresponde, con tres columnas que miden lo que dicen. A la izquierda, detrás
 * de la copia no hay nada, y su hilo cruza hasta el trozo de la otra. A la derecha cada una tiene el suyo.
 *
 * El 99 no cabe a escala, y su columna va cortada. Al devolver un trozo, glibc escribe en los 16 primeros bytes, así que las
 * dos primeras columnas se van y la tercera se queda donde estaba.
 */
import { caja, cartela, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { REPOSO } from './casos.ts';
import type { Escena, Estado, Mitad, Numero, Objeto, Trozo } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/** Lo que mide una unidad de altura. */
const POR_UNIDAD = 0.3;
/** Lo que pasa de aquí se corta. */
const CABE = 12;

const CELDA = 4.2;
const OBJETO = 2 * CELDA + 0.6;
const PASO = OBJETO + 0.8;
const COLUMNA = 2.95;
const SUELO = 0.5;
const BANDEJA = 0.4;
const ENCIMA = SUELO + BANDEJA;
const Z = { trozo: -4.3, objeto: 2.5, clase: 6.4, linea: 8 } as const;
/** Desde detrás de los trozos hasta delante de la línea de código. */
const MESA = { desde: -7, hasta: 9 } as const;

const CENTRO: Readonly<Record<Mitad, number>> = { superficial: -PASO - 0.7, profunda: PASO + 0.7 };
const MITADES = ['superficial', 'profunda'] as const satisfies readonly Mitad[];

/** Los sitios de cada mitad, de izquierda a derecha. El trozo 1 está detrás del primero, y así los tres. */
type Quien = 'real' | 'otro' | 'tercero';
const PUESTO: Readonly<Record<Quien, Numero>> = { real: 1, otro: 2, tercero: 3 };
const enX = (mitad: Mitad, puesto: Numero): number => CENTRO[mitad] + (puesto - 1.5) * PASO;

const enciende = ({ luz }: Estado, ...claves: readonly string[]): number =>
  claves.some((una) => luz.includes(una)) ? 1 : 0;

const DELANTE: Mas = { aparte: [0, 1.6, 0.4], turno: 0.3 };
const DETRAS: Mas = { aparte: [0, 0.8, 0.2], turno: 0.3 };

const estelasDe = ({ real, otro, tercero }: Escena): readonly (readonly [Quien, Objeto])[] => [
  ['real', real],
  ...(otro === undefined ? [] : [['otro', otro] as const]),
  ...(tercero === undefined ? [] : [['tercero', tercero] as const]),
];
/** De quién es la dirección que guarda cada estela viva. */
const guardadas = (escena: Escena): readonly (Numero | undefined)[] =>
  estelasDe(escena).map(([, { y }]) => y);

/** Una estela: cuántas alturas hay y dónde está la primera. */
function estela(mitad: Mitad, quien: Quien, uno: Objeto, estado: Estado): readonly Solido[] {
  const { nombre, tambien, n, y, es } = uno;
  const id = `${mitad}/${nombre}`;
  const pieza = `${mitad}/${quien === 'real' ? 'real' : 'prueba'}`;
  const luz = enciende(estado, quien === 'tercero' ? id : pieza);
  const x = enX(mitad, PUESTO[quien]);
  if (es === 'muerto')
    return [
      caja(`${id}/bandeja`, pieza, [x, SUELO, Z.objeto], [OBJETO, BANDEJA, 5.2], 'carton', {
        tono: -0.6,
        luz: luz * 0.5,
        impresos: [letra(nombre, 1.45, [0, 1.9])],
        ...DELANTE,
      }),
    ];
  // A la izquierda están explicados aparte los miembros de `real` y la dirección de la copia.
  const deN = mitad === 'superficial' && quien === 'real' ? `${pieza}/n` : pieza;
  const deY = mitad === 'superficial' ? `${pieza}/y` : pieza;
  const alto = es === 'a medias' ? 0.4 : 0.8;
  const miembro = (
    suya: string,
    cual: string,
    [corre, ancho]: readonly [number, number],
    valor: string,
    cuerpo: number,
  ): readonly Solido[] => {
    const encendida = Math.max(luz, enciende(estado, suya));
    return [
      caja(`${id}/${cual}`, suya, [x + corre, ENCIMA, Z.objeto - 1.35], [ancho - 0.12, alto, 2.2], 'papel', {
        luz: encendida,
        tono: corre < 0 ? 0.25 : -0.05,
        impresos: valor === '' ? [] : [letra(valor, cuerpo)],
        ...DELANTE,
      }),
      caja(
        `${id}/${cual}/pie`,
        suya,
        [x + corre, ENCIMA, Z.objeto + 0.45],
        [ancho - 0.12, 0.06, 1.3],
        'papel',
        { impresos: [letra(cual, 1.3)], ...DELANTE },
      ),
    ];
  };
  const [trozo] = y === undefined ? [undefined] : [estado[mitad].trozos[y]];
  const direccion = es === 'a medias' ? '' : (trozo?.donde ?? 'nulo');
  return [
    caja(`${id}/bandeja`, pieza, [x, SUELO, Z.objeto], [OBJETO, BANDEJA, 5.2], 'carton', {
      tono: 0.2,
      luz,
      impresos: [letra(nombre, 1.45, [tambien === undefined ? 0 : -2.6, 1.9])],
      ...DELANTE,
    }),
    ...(es === 'vector'
      ? miembro(deY, 'y_', [0, 2 * CELDA], 'std::vector', 1.2)
      : [
          ...miembro(deN, 'n_', [-CELDA / 2, CELDA], n, 1.4),
          ...miembro(deY, 'y_', [CELDA / 2, CELDA], direccion, 1.4),
        ]),
    // El otro nombre es una chapa pegada en la misma bandeja.
    ...(tambien === undefined
      ? []
      : [
          caja(`${id}/tambien`, pieza, [x + 1.9, ENCIMA, Z.objeto + 1.9], [5, 0.2, 1.4], 'cobre', {
            luz,
            tono: 0.2,
            impresos: [letra(tambien, 1.25)],
            ...DELANTE,
          }),
        ]),
  ];
}

/** Lo que ocupa, tal como se le pidió a `new`. */
const bytesDe = (alturas: Trozo['alturas']): string =>
  alturas === 'un millón' ? '8 MB' : `${String(8 * alturas.length)} bytes`;

/** Un millón de alturas no caben, ni a escala ni contadas. Se plantan unas pocas, finas y apretadas. */
const bosque = (id: string, pieza: string, x: number, luz: number): Solido => {
  const [cuantas, paso] = [[22, 1, 7], 0.4] as const;
  const hastaElCentro = (eje: 0 | 2): number => ((cuantas[eje] - 1) / 2) * paso;
  return {
    id,
    pieza,
    forma: 'cilindro',
    en: [x - hastaElCentro(0), ENCIMA, Z.trozo - 0.6 - hastaElCentro(2)],
    mide: [0.28, 2.4, 0.28],
    copias: { cuantas, paso: [paso, 0, paso] },
    material: 'resina',
    luz,
    ...DETRAS,
  };
};

/** Un trozo de memoria: su bandeja, con la dirección en la que empieza, y las alturas que queden en él. */
function trozo(mitad: Mitad, cual: Numero, que: Trozo, estado: Estado): readonly Solido[] {
  const escena = estado[mitad];
  const { donde, alturas, devuelto } = que;
  const id = `${mitad}/trozo/${String(cual)}`;
  const pieza =
    mitad === 'superficial'
      ? 'superficial/alturas'
      : cual === 1
        ? 'profunda/real/alturas'
        : 'profunda/prueba/alturas';
  const luz = enciende(estado, pieza, id);
  const x = enX(mitad, cual);
  // La altura que se corrige es la tercera del trozo que tiene la copia.
  const seCorrige = cual === (escena.otro?.y ?? 1) && (mitad === 'superficial' || cual !== 1);
  const como = devuelto > 0 ? 'devuelto' : guardadas(escena).includes(cual) ? bytesDe(alturas) : 'perdido';
  // A la derecha de la cámara, cada columna tapa el borde de la siguiente, y el número se aparta un poco.
  const corre = mitad === 'profunda' ? 0.2 : 0;
  const columna = (i: number, y: number, alto: number, texto: string | null, resto = ''): Solido => {
    const suya = i === 2 && seCorrige ? `${pieza}/ultima` : pieza;
    return {
      id: `${id}/${String(i)}${resto}`,
      pieza: suya,
      forma: 'cilindro',
      en: [x + (i - 1) * COLUMNA, y, Z.trozo - 0.6],
      mide: [COLUMNA - 0.2, alto, COLUMNA - 0.2],
      material: 'resina',
      luz: Math.max(luz, enciende(estado, suya)),
      impresos: texto === null ? [] : [letra(texto, 1.5, [corre, 0], { letra: 'interfaz' })],
      ...DETRAS,
    };
  };
  return [
    caja(`${id}/bandeja`, pieza, [x, SUELO, Z.trozo], [OBJETO, BANDEJA, 5], 'carton', {
      tono: devuelto > 0 ? -0.75 : -0.3,
      luz: devuelto > 0 ? luz * 0.6 : luz,
      impresos: [
        letra(donde, 1.4, [donde.length > 4 ? -2.5 : -2.85, 1.6]),
        letra(como, 1.4, [1.6, 1.6], { letra: 'interfaz' }),
      ],
      ...DETRAS,
    }),
    ...(alturas === 'un millón'
      ? [bosque(`${id}/muchas`, pieza, x, luz)]
      : [
          ...(alturas.includes(null)
            ? [
                caja(
                  `${id}/glibc`,
                  pieza,
                  [x - COLUMNA / 2, ENCIMA, Z.trozo - 0.6],
                  [2 * COLUMNA - 0.2, 0.3, COLUMNA - 0.2],
                  'aluminio',
                  { luz: luz * 0.6, tono: 0.2, impresos: [letra('glibc', 1.5)], ...DETRAS },
                ),
              ]
            : []),
          ...alturas.flatMap((una, i) => {
            if (una === null) return [];
            const mide = Number(una.replace(',', '.'));
            return mide > CABE
              ? [columna(i, ENCIMA, 3.5, null), columna(i, ENCIMA + 3.8, 0.75, una, '/encima')]
              : [columna(i, ENCIMA, mide * POR_UNIDAD, una)];
          }),
        ]),
  ];
}

/** El hilo va de `y_` a la primera altura. Cuando el trozo se ha devuelto, el hilo no lo sabe. */
function hilo(mitad: Mitad, quien: Quien, { nombre, y }: Objeto, estado: Estado): readonly Solido[] {
  if (y === undefined) return [];
  const suya = `${mitad}/${quien === 'real' ? 'real' : 'prueba'}`;
  const pieza = mitad === 'superficial' ? `${suya}/y` : suya;
  const desde: V3 = [enX(mitad, PUESTO[quien]) + CELDA / 2, SUELO + 1.2, Z.objeto - 2.2];
  // Donde acaban dos, cada uno se para a un lado.
  const alLado = quien === 'real' ? -0.5 : 0.5;
  const hasta: V3 = [enX(mitad, y) - COLUMNA + alLado, SUELO + 0.2, Z.trozo + 2.78];
  return flecha(
    `${mitad}/hilo/${nombre}/${String(y)}`,
    pieza,
    desde,
    hasta,
    { arco: 0.2, radio: 0.13 },
    { luz: enciende(estado, pieza, quien === 'tercero' ? `${mitad}/${nombre}` : suya), ...DETRAS },
  );
}

/** Lo que contestan sale en el sitio que haya quedado libre: el del segundo trozo o, si está ocupado, el de la copia. */
function aviso(mitad: Mitad, { aviso: que, trozos }: Escena): readonly Solido[] {
  if (que === undefined) return [];
  const x = enX(mitad, 2);
  const deTrozo = que.pieza.endsWith('/alturas');
  const largo = que.renglones.some((uno) => uno.length > 11);
  const [en, como]: readonly [V3, { readonly alza: number; readonly cuerpo: number }] = !deTrozo
    ? [[x, SUELO, Z.objeto + 0.4], { alza: 0.3, cuerpo: 1.2 }]
    : trozos[2] === undefined
      ? [[x + (largo ? 0 : 0.3), SUELO, Z.trozo + 0.3], { alza: 0.4, cuerpo: largo ? 0.99 : 1.15 }]
      : [[x, ENCIMA, Z.objeto - 0.6], { alza: 0, cuerpo: 1.1 }];
  // Cuando sale es lo que acaba de pasar, así que siempre va encendido.
  return cartela(
    `aviso/${que.pieza}`,
    que.pieza,
    en,
    { renglones: que.renglones, ...como },
    { luz: 0.8, ...DETRAS },
  );
}

/** El tablero en el que están las estelas. La función que recibe un parámetro más tiene el suyo, con quien la llama dentro. */
function tableros(cual: Mitad, estado: Estado): readonly Solido[] {
  const { clase, linea, tercero } = estado[cual];
  const enZ = (MESA.hasta + MESA.desde) / 2;
  const tablero = (id: string, pieza: string, x: number, ancho: number, escrito: boolean): Solido =>
    caja(id, pieza, [x, 0, enZ], [ancho, SUELO, MESA.hasta - MESA.desde], 'carton', {
      tono: -0.15,
      luz: enciende(estado, id),
      impresos: escrito
        ? [
            letra(clase, 1.5, [0, Z.clase - enZ], { letra: 'interfaz' }),
            letra(linea, linea.length > 26 ? 0.95 : 1.3, [0, Z.linea - enZ]),
          ]
        : [],
    });
  if (tercero === undefined) return [tablero(cual, cual, CENTRO[cual], 2 * PASO, true)];
  const entreLosDos = (enX(cual, 2) + enX(cual, 3)) / 2;
  return [
    tablero(cual, cual, enX(cual, 1) - 0.1, PASO - 0.2, false),
    tablero(`${cual}/funcion`, `${cual}/prueba`, entreLosDos, 2 * PASO, true),
  ];
}

function mitad(cual: Mitad, estado: Estado): readonly Solido[] {
  const escena = estado[cual];
  return [
    ...tableros(cual, estado),
    ...estelasDe(escena).flatMap(([quien, uno]) => [
      ...estela(cual, quien, uno, estado),
      ...hilo(cual, quien, uno, estado),
    ]),
    ...([1, 2, 3] as const).flatMap((numero) => {
      const suyo = escena.trozos[numero];
      return suyo === undefined ? [] : trozo(cual, numero, suyo, estado);
    }),
    ...aviso(cual, escena),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => MITADES.flatMap((cual) => mitad(cual, estado));

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
