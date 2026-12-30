/**
 * La pila es una escalera que baja hacia la derecha, con un escalón por llamada. En cada escalón hay una bandeja, que es el
 * marco, y en ella un hueco por objeto, en el orden en que están escritos. El objeto que vive llena su hueco. El que muere
 * sale a la mesa, delante de su función, con el puesto en el que ha muerto.
 *
 * Al abandonar una función, su bandeja se aparta y el escalón se queda vacío. La excepción espera detrás, en un atril que no
 * es de ningún escalón, y por eso sigue ahí cuando ya no queda la función que la lanzó.
 */
import {
  caja,
  cartela,
  conCamara,
  flecha,
  flechaConCodos,
  letra,
  medidaDe,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { REPOSO } from './casos.ts';
import type { Dice, Estado, Marco, Objeto } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

const RENGLON = 2.45;
const HONDO = 10.6;
const DELANTE = HONDO / 2;
const BANDEJA = 0.4;

/** Los escalones, con las líneas que lleva escritas cada función. */
const ESCALON: Readonly<
  Record<
    Marco,
    { readonly x: number; readonly ancho: number; readonly alto: number; readonly lineas: number }
  >
> = {
  main: { x: -12.9, ancho: 14.6, alto: 6.6, lineas: 4 },
  paso: { x: 0.4, ancho: 11, alto: 4.6, lineas: 3 },
  mover: { x: 11.9, ancho: 11, alto: 2.6, lineas: 3 },
};
const TODOS_LOS_MARCOS: readonly Marco[] = ['main', 'paso', 'mover'];
/** Lo que se echa a la derecha la bandeja que se abandona. */
const SE_APARTA = 3.4;

const OBJETOS: Readonly<
  Record<
    Objeto,
    { readonly pieza: string; readonly marco: Marco; readonly linea: number; readonly corre: number }
  >
> = {
  ventana: { pieza: 'main/ventana', marco: 'main', linea: 0, corre: -2 },
  simulacion: { pieza: 'main/try/simulacion', marco: 'main', linea: 1, corre: 2 },
  rejilla: { pieza: 'paso/rejilla', marco: 'paso', linea: 0, corre: 0 },
  resumen: { pieza: 'paso/resumen', marco: 'paso', linea: 2, corre: 0 },
  fuerza: { pieza: 'mover/fuerza', marco: 'mover', linea: 0, corre: 0 },
  aceleracion: { pieza: 'mover/aceleracion', marco: 'mover', linea: 2, corre: 0 },
};
const TODOS = [
  'ventana',
  'simulacion',
  'rejilla',
  'resumen',
  'fuerza',
  'aceleracion',
] as const satisfies readonly Objeto[];

/** Lo que mide un objeto vivo, y lo que mide la ficha del que ha muerto. */
const VIVO: V3 = [9.4, 0.95, 2];
const MUERTO: V3 = [9.4, 0.2, 2.2];
/** La letra de los nombres y la de las líneas de código que se ejecutan. */
const NOMBRE = 1.37;
const LINEA = 1.25;
/** Clara, para que la letra salga siempre negra. */
const VERDE: Mas = { tono: 0.6 };

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const SUBE = {
  bandeja: { aparte: [0, 1.2, 0], turno: 0.6 },
  bloque: { aparte: [0, 2, 0], turno: 0.4 },
  ficha: { aparte: [0, 3.6, 0], turno: 0 },
} as const satisfies Record<string, Mas>;

/** Con su propio `try`, `paso` tiene una línea más, y `resumen` baja a la última. */
const vigila = ({ paso }: Estado): boolean => paso === 'atiende' || paso === 'relanza';
const lineasDe = (marco: Marco, estado: Estado): number =>
  marco === 'paso' && vigila(estado) ? 4 : ESCALON[marco].lineas;

/** Dónde queda una línea de una función, encima de su bandeja. */
const enLinea = (marco: Marco, linea: number, estado: Estado, corre = 0): V3 => {
  const { x, alto } = ESCALON[marco];
  return [
    x + corre + (estado.seVa === marco ? SE_APARTA : 0),
    alto + BANDEJA,
    (linea - (lineasDe(marco, estado) - 1) / 2) * RENGLON,
  ];
};

/** El cartón de un `try`, que va debajo de lo que se vigila. */
const DEL_TRY = 0.12;

const deObjeto = (cual: Objeto, estado: Estado): V3 => {
  const { marco, linea, corre } = OBJETOS[cual];
  const [x, y, z] = enLinea(marco, cual === 'resumen' && vigila(estado) ? 3 : linea, estado, corre);
  return [x, cual === 'simulacion' ? y + DEL_TRY : y, z];
};

/** Los muertos de cada función van delante de ella, uno detrás de otro según han ido muriendo. */
const enLaMesa = (cual: Objeto, { muertos }: Estado): V3 => {
  const { marco } = OBJETOS[cual];
  const puesto = muertos.filter((uno) => OBJETOS[uno].marco === marco).indexOf(cual);
  return [ESCALON[marco].x, 0, DELANTE + 1.75 + 2.4 * puesto];
};

/** Con `new`, el objeto no está en el marco: vive en la mesa, y en el marco se queda el puntero. */
const conNew = (cual: Objeto, { paso }: Estado): boolean => cual === 'rejilla' && paso === 'puntero';
const EN_EL_MONTON: V3 = [ESCALON.paso.x, 0, DELANTE + 3];

/** La memoria de la pila. Sigue ahí cuando la función ha acabado. */
const PILA: readonly Solido[] = TODOS_LOS_MARCOS.map((marco) => {
  const { x, ancho, alto } = ESCALON[marco];
  return caja(`pila/${marco}`, null, [x, 0, 0], [ancho + 0.4, alto, HONDO + 0.4], 'carton', { tono: -0.35 });
});

function marco(cual: Marco, estado: Estado): readonly Solido[] {
  if (!estado.marcos.includes(cual)) return [];
  const { ancho, alto } = ESCALON[cual];
  const [x] = enLinea(cual, 0, estado);
  const promete = cual === 'paso' && estado.paso === 'noexcept';
  return [
    caja(`bandeja/${cual}`, cual, [x, alto, 0], [ancho, BANDEJA, HONDO], 'papel', {
      tono: -0.25,
      // En medio de `paso` está la llamada, algo atrás para que `resumen` no le toque las letras cuando nace. Con una masa de
      // cero no se vuelve de ella.
      impresos:
        cual === 'paso' && !vigila(estado) ? [letra(`mover(${String(estado.masa)});`, LINEA, [0, -0.5])] : [],
      ...SUBE.bandeja,
    }),
    caja(
      `nombre/${cual}`,
      cual,
      [x, (alto + BANDEJA) / 2, DELANTE + 0.2],
      [promete ? ancho : 9.4, 0.15, 3],
      'papel',
      {
        giro: [90, 0, 0],
        impresos: [promete ? letra('paso noexcept', 1.35) : letra(cual, 2.6)],
        ...SUBE.bandeja,
      },
    ),
    ...(promete
      ? [
          // Llena el margen de la bandeja, entre `main` y los objetos.
          caja('promesa', 'paso', [x - ancho / 2 + 0.25, alto, 0], [1, 4, HONDO], 'aluminio', SUBE.bandeja),
        ]
      : []),
    ...TODOS.filter((uno) => OBJETOS[uno].marco === cual && !ocupa(uno, estado)).map((uno) => {
      const { pieza } = OBJETOS[uno];
      return caja(`hueco/${uno}`, pieza, deObjeto(uno, estado), [9.4, 0.12, 2.1], 'carton', {
        tono: -0.7,
        luz: estado.muertos.includes(uno) ? 0 : enciende(estado, pieza),
        impresos: [letra(uno, NOMBRE)],
        ...SUBE.bandeja,
      });
    }),
  ];
}

/** Si hay algo encima de su hueco, y no se ve lo que pone. */
const ocupa = (cual: Objeto, { vivos, aMedias }: Estado): boolean => vivos.includes(cual) || aMedias === cual;

function objeto(uno: Objeto, estado: Estado): readonly Solido[] {
  const { pieza, marco: suyo } = OBJETOS[uno];
  const luz = enciende(estado, pieza);
  const id = `objeto/${uno}`;
  if (estado.vivos.includes(uno)) {
    const fuera = conNew(uno, estado);
    return [
      caja(id, pieza, fuera ? EN_EL_MONTON : deObjeto(uno, estado), VIVO, 'laca', {
        luz,
        impresos: [letra(fuera ? `*${uno}` : uno, NOMBRE)],
        ...VERDE,
        ...SUBE.ficha,
      }),
      ...(fuera && estado.marcos.includes(suyo) ? puntero(uno, estado) : []),
    ];
  }
  if (estado.aMedias === uno)
    return [
      caja(id, pieza, deObjeto(uno, estado), [VIVO[0], VIVO[1] / 2, VIVO[2]], 'carton', {
        luz,
        impresos: [letra(uno, NOMBRE)],
        ...SUBE.ficha,
      }),
    ];
  const puesto = estado.muertos.indexOf(uno);
  if (puesto < 0) return [];
  return [
    caja(id, pieza, enLaMesa(uno, estado), MUERTO, 'papel', {
      luz,
      impresos: [letra(String(puesto + 1), 1.6, [-3.7, 0]), letra(uno, 1.1, [0.9, 0])],
      ...SUBE.ficha,
    }),
  ];
}

/** Lo que guarda el marco cuando el objeto está en otra parte: su dirección. */
function puntero(cual: Objeto, estado: Estado): readonly Solido[] {
  const { pieza } = OBJETOS[cual];
  const [x, y, z] = deObjeto(cual, estado);
  const luz = enciende(estado, pieza);
  const [borde, alto] = [x + 5.05, y + VIVO[1] / 2 + 0.06];
  return [
    caja(`puntero/${cual}`, pieza, [x, y, z], [VIVO[0], VIVO[1] / 2, VIVO[2]], 'aluminio', {
      luz,
      tono: 0.3,
      impresos: [letra(cual, NOMBRE)],
      ...SUBE.ficha,
    }),
    ...(estado.seVa === 'paso'
      ? []
      : flechaConCodos(
          `apunta/${cual}`,
          pieza,
          [
            [x + 4.4, alto, z],
            [borde, alto, z],
            [borde, y + 0.1, DELANTE + 0.5],
            [borde, EN_EL_MONTON[1] + VIVO[1] / 2, EN_EL_MONTON[2]],
            [EN_EL_MONTON[0] + VIVO[0] / 2 + 0.1, EN_EL_MONTON[1] + VIVO[1] / 2, EN_EL_MONTON[2]],
          ],
          { radio: 0.1 },
          { luz, ...SUBE.ficha },
        )),
  ];
}

/** Un `catch` escrito: la barra de cobre de una línea. */
const barra = (
  id: string,
  pieza: string,
  en: V3,
  ancho: number,
  luz: number,
  impresos: Mas['impresos'] = [],
): Solido => caja(id, pieza, en, [ancho, 0.7, 2], 'cobre', { luz, impresos, tono: 0.2, ...SUBE.bandeja });

/** El bloque que se vigila en `main`, y lo que se hace si algo sale de él. */
function vigilancia(estado: Estado): readonly Solido[] {
  return [
    caja('try', 'main/try', enLinea('main', 1.5, estado), [14, DEL_TRY, 2 * RENGLON - 0.1], 'cobre', {
      tono: 0.35,
      impresos: [
        letra('try', LINEA, [-5.2, -RENGLON / 2]),
        letra('paso();', LINEA, [-0.6, RENGLON / 2 - 0.3]),
      ],
      ...SUBE.bandeja,
    }),
    barra('catch', 'main/catch', enLinea('main', 3, estado), 14.4, enciende(estado, 'main/catch'), [
      letra('catch (domain_error&)', 1.05),
    ]),
  ];
}

/** Lo que añade `paso` cuando se mete en medio: su `try` y su `catch`, con el `throw;` dentro si la deja seguir. */
function enMedio(estado: Estado): readonly Solido[] {
  if (!estado.marcos.includes('paso') || !vigila(estado)) return [];
  const relanza = estado.paso === 'relanza';
  const [x, y, z] = enLinea('paso', 2, estado);
  const luz = enciende(estado, 'paso') * (estado.atiende === 'paso' ? 1 : 0);
  return [
    caja('try-de-paso', 'paso', enLinea('paso', 1, estado), [10.7, DEL_TRY, 2.1], 'cobre', {
      tono: 0.35,
      impresos: [letra('try', LINEA, [-4.1, -0.15]), letra('mover(0);', LINEA, [1.4, -0.15])],
      ...SUBE.bandeja,
    }),
    ...(relanza
      ? [
          barra('catch-de-paso', 'paso', [x - 1.98, y, z], 7.04, luz, [letra('catch (...)', 1.03)]),
          barra('throw-de-paso', 'paso', [x + 3.58, y, z], 3.84, luz, [letra('throw;', 1.03)]),
        ]
      : [barra('catch-de-paso', 'paso', [x, y, z], 10.7, luz, [letra('catch (...)', 1.1)])]),
  ];
}

/** Lo que mide la excepción y a qué altura está, para que la escalera no la tape. */
const LETRA_DEL_ATRIL = 1.2;
const ATRIL: V3 = [8, 0, -DELANTE - 3.6];
const ALZA = 3.5;
const enSuCartela = (renglones: Dice) => ({ renglones, cuerpo: LETRA_DEL_ATRIL });
/** El borde de abajo de su cartela. */
const AL_PIE: V3 = [ATRIL[0] - 1.6, ALZA + 0.1, ATRIL[2] + 1.7];
/** El de la izquierda, a media altura. Depende de lo que diga la excepción. */
const alLado = (dice: Dice): V3 => [
  ATRIL[0] - medidaDe(enSuCartela(dice))[0] / 2 - 0.1,
  ALZA + 1.2,
  ATRIL[2],
];

/** Dónde se pone la que acaba de crearse: a la derecha de quien la ha lanzado. */
function alLadoDe(quien: string, estado: Estado): V3 {
  const objeto = TODOS.find((uno) => OBJETOS[uno].pieza === quien);
  const [x, y, z] = objeto === undefined ? enLinea('mover', 1, estado) : deObjeto(objeto, estado);
  return [x + 7, y, z];
}

function excepciones(estado: Estado): readonly Solido[] {
  const { excepciones: todas, recien, atiende } = estado;
  // Mientras se atiende, la que se mira es la rama del `catch`. Ella solo asoma.
  const luz = enciende(estado, 'excepcion') * (atiende === undefined ? 1 : 0.5);
  return todas.flatMap((dice, i) => {
    const id = `excepcion/${String(i)}`;
    const aparte: Mas = { aparte: [0, 1.4, -2.4], turno: 0.2 };
    if (recien !== undefined && i === todas.length - 1)
      return [caja(id, 'excepcion', alLadoDe(recien, estado), [2.4, 0.9, 2], 'oro', { luz, ...aparte })];
    // La segunda asoma por encima de la primera.
    const [x, y, z] = ATRIL;
    return cartela(
      id,
      'excepcion',
      [x, y, z - 3.9 * i],
      { ...enSuCartela(dice), alza: ALZA + 1.9 * i, grosor: 0.4, material: 'oro' },
      { luz, tono: 0.2, ...aparte },
    );
  });
}

/** Lo que hace `mover` si la masa es cero, y la flecha hasta lo que ha creado. */
function corte(estado: Estado): readonly Solido[] {
  if (!estado.marcos.includes('mover')) return [];
  const [x, y, z] = enLinea('mover', 1, estado);
  const laCrea = estado.excepciones.length > 0 && estado.recien === undefined && estado.seVa !== 'mover';
  return [
    caja('corte', 'mover/lanzar', [x, y, z], [VIVO[0], 0.7, 2], 'cobre', {
      luz: enciende(estado, 'mover/lanzar'),
      tono: 0.2,
      impresos: [letra(estado.corta, NOMBRE)],
      ...SUBE.bloque,
    }),
    ...(laCrea
      ? flecha(
          'la-crea',
          'mover/lanzar',
          [x + 5, y + 0.3, z],
          [x + 5, ALZA + 0.2, ATRIL[2] + 1.7],
          { arco: 1.2, radio: 0.1 },
          SUBE.bloque,
        )
      : []),
  ];
}

/** Quien atiende la excepción no la tiene: la mira allí donde está. */
function mira(estado: Estado): readonly Solido[] {
  const { atiende, excepciones: todas } = estado;
  const [una] = todas;
  if (atiende === undefined || una === undefined) return [];
  const enMain = atiende === 'main';
  const [x, y, z] = enLinea(atiende, enMain ? 3 : 2, estado);
  return flecha(
    'la-mira',
    enMain ? 'main/catch' : 'paso',
    [x + (enMain ? 7.35 : 5.45), y + 0.35, z - 0.4],
    enMain ? alLado(una) : AL_PIE,
    { arco: enMain ? 1.6 : 0.8, radio: 0.1 },
    { luz: enciende(estado, enMain ? 'main/catch' : 'paso') },
  );
}

/** Cómo acaba el programa cuando no acaba por donde debía. */
function cartel({ cartel: que, luz }: Estado): readonly Solido[] {
  if (que === undefined) return [];
  return cartela(
    'cartel',
    que.pieza,
    [ESCALON.main.x, 0, DELANTE + 2.9],
    { renglones: que.renglones, cuerpo: 1.3, alza: 0.5 },
    { luz: luz.includes(que.pieza) ? 1 : 0, aparte: [0, 1, 1.5], turno: 0.3 },
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...PILA,
  ...estado.marcos.flatMap((cual) => marco(cual, estado)),
  ...vigilancia(estado),
  ...enMedio(estado),
  ...TODOS.flatMap((uno) => objeto(uno, estado)),
  ...corte(estado),
  ...excepciones(estado),
  ...mira(estado),
  ...cartel(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
