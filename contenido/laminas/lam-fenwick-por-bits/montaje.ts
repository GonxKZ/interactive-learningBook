/**
 * Un tablero con una columna por posición. En ella está escrito su número en binario, de abajo arriba: el bit del 1, el del
 * 2, el del 4… Encima, una tabla por casilla, con lo que guarda. Cada una va en el renglón de su último uno, acaba en su
 * columna y se alarga hacia la izquierda tantos números como valga ese uno.
 *
 * Por eso, para sumar hasta una columna, basta con mirar los unos que tiene: en el renglón de cada uno, la primera tabla
 * que hay hacia la izquierda es la que hace falta. Un marco que corre, como el de una regla de cálculo, dice qué posición
 * se está mirando, y en la tira de delante está lo que se pide y lo que se lleva.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { atril, caja, conCamara, letra } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { BITS, CUANTAS, hasta, REPOSO, tramoDe, ultimoUno } from './casos.ts';
import type { Estado } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/** Las posiciones, con la 0, que no tiene casilla. */
const COLUMNAS = hasta(CUANTAS, 0);
const LOS_BITS = hasta(BITS - 1, 0);

/** En qué renglón está el último uno, contando desde el del 1. */
const ultimoDe = (posicion: number): number => Math.log2(ultimoUno(posicion));
const tieneUno = (posicion: number, bit: number): boolean => (posicion & (1 << bit)) !== 0;

/* ---- Las medidas ---- */

const PASO = 2.25;
/** Lo que se deja a la izquierda para escribir lo que vale cada renglón. */
const MARGEN = 2.7;
const LARGO = COLUMNAS.length * PASO + MARGEN;
const xDe = (posicion: number): number => MARGEN / 2 + (posicion - CUANTAS / 2) * PASO;

const TABLERO = 0.35;
const { giro, punto } = atril([0, 0, 8]);
/** Lo que sube cada cosa desde el borde de delante. En cada renglón, los bits van debajo de las tablas. */
const TIRA = { sube: 1.15, fondo: 2.2, cuerpo: 1.8 } as const;
const DELANTE = 2.45;
const SITIO = 3.6;
const NUMERO = { sube: 5.35, fondo: 1.6 } as const;
const RENGLON = { primero: 7.05, paso: 3.15, tabla: 1.35, bit: 1.3 } as const;
const subeDelBit = (bit: number): number => RENGLON.primero + bit * RENGLON.paso;
const subeDeLaTabla = (bit: number): number => subeDelBit(bit) + (RENGLON.bit + RENGLON.tabla) / 2 + 0.24;
const DETRAS = subeDeLaTabla(BITS - 1) + RENGLON.tabla / 2 + 0.45;
const GRUESO = { tabla: 0.3, chapa: 0.1, uno: 0.14, numero: 0.14, marco: 0.12 } as const;
/** Las tablas no tocan el tablero. El marco corre por debajo de ellas, y así no pisa ninguna letra. */
const HUECO = GRUESO.marco + 0.03;
/** Lo que se levantan las casillas que ya se han cogido. */
const COGIDA = 0.25;

/** Desde dónde se mira, en grados. */
const MIRADA = { grados: -8, altura: 40 } as const;
/** Al despiezarlo, cada cosa sale hacia quien mira, y así no tapa lo que está escrito al lado. */
function hacia(cuanto: number): V3 {
  const [grados, altura] = [(MIRADA.grados * Math.PI) / 180, (MIRADA.altura * Math.PI) / 180];
  const enLaMesa = cuanto * Math.cos(altura);
  return [enLaMesa * Math.sin(grados), cuanto * Math.sin(altura), enLaMesa * Math.cos(grados)];
}

/** Las placas de los números y las chapas de las sumas, un poco más oscuras que el papel para que se distingan. */
const GRIS = { material: 'oxido', tono: -0.42 } as const;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
/** Con el signo menos de verdad, que es más ancho que el guion. */
const enTexto = (numero: number): string => String(numero).replace('-', '−');

/* ---- El tablero y lo que lleva escrito ---- */

const elTablero = (): Solido => {
  const [enMedio, fondo] = [(DELANTE + DETRAS) / 2, DETRAS - DELANTE];
  return caja('tablero', 'posicion', punto(0, enMedio), [LARGO + 0.5, TABLERO, fondo], 'carton', {
    giro,
    impresos: [
      ...COLUMNAS.map((posicion) =>
        letra(String(posicion), 1.6, [xDe(posicion), enMedio - SITIO], { letra: 'interfaz' }),
      ),
      ...LOS_BITS.flatMap((bit) => {
        const z = enMedio - subeDelBit(bit);
        return [
          // Lo que vale el renglón.
          letra(String(2 ** bit), 1.75, [xDe(0) - (PASO + MARGEN) / 2, z - 0.55], { letra: 'interfaz' }),
          ...COLUMNAS.filter((posicion) => !tieneUno(posicion, bit)).map((posicion) =>
            letra('0', 1.75, [xDe(posicion), z]),
          ),
        ];
      }),
    ],
  });
};

/** Los unos, en su ficha. El último de cada número va en una negra. */
const losUnos = (estado: Estado): readonly Solido[] =>
  COLUMNAS.flatMap((posicion) =>
    LOS_BITS.filter((bit) => tieneUno(posicion, bit)).map((bit) => {
      const esElUltimo = bit === ultimoDe(posicion);
      const id = `uno-${String(posicion)}-${String(bit)}`;
      return caja(
        id,
        esElUltimo ? 'posicion/ultimo-uno' : 'posicion',
        punto(xDe(posicion), subeDelBit(bit), TABLERO),
        [1.4, GRUESO.uno, RENGLON.bit],
        esElUltimo ? 'plastico' : 'papel',
        {
          ...{ giro, luz: luzDe(estado, id), impresos: [letra('1', 1.75)] },
          ...(esElUltimo && { ejemplar: String(posicion) }),
        },
      );
    }),
  );

/* ---- Lo que va encima ---- */

/** La pieza de cada renglón, del más corto al más largo. */
const PIEZAS = [
  'casillas/impares',
  'casillas/de-dos',
  'casillas/de-cuatro',
  'casillas/ocho',
  'casillas/dieciseis',
] as const;

/** La chapa en la que va escrito lo que guarda, en la última columna de su tabla. Es del mismo color que los números. */
const laChapa = (tabla: Solido, en: V3, guarda: number): Solido => ({
  ...caja(
    `suma-${tabla.id}`,
    tabla.pieza ?? null,
    en,
    [PASO - 0.4, GRUESO.chapa, RENGLON.tabla - 0.2],
    GRIS.material,
    { giro, tono: GRIS.tono, luz: tabla.luz ?? 0, impresos: [letra(enTexto(guarda), 1.6)] },
  ),
  ...(tabla.ejemplar !== undefined && { ejemplar: tabla.ejemplar }),
  ...(tabla.aparte !== undefined && { aparte: tabla.aparte }),
});

/** Una tabla por casilla, tan larga como lo que suma. La suma va en su columna. */
function unaTabla(estado: Estado, posicion: number, guarda: number): readonly Solido[] {
  const bit = ultimoDe(posicion);
  const [desde = posicion, larga] = [tramoDe(posicion)[0], 2 ** bit];
  const id = `tabla-${String(posicion)}`;
  const enMedio = (desde + posicion) / 2;
  const alto = TABLERO + HUECO + (estado.cogidas.includes(posicion) ? COGIDA : 0);
  const tabla = caja(
    id,
    PIEZAS[bit] ?? 'casillas',
    punto(xDe(enMedio), subeDeLaTabla(bit), alto),
    [larga * PASO - 0.16, GRUESO.tabla, RENGLON.tabla],
    'papel',
    {
      ...{ giro, ejemplar: String(posicion), luz: luzDe(estado, id), aparte: hacia(0.4) },
      // Cada palabra en una columna, y así el marco no pisa ninguna. En las cortas no caben, y se ve por dónde van.
      impresos: (larga < 4 ? [] : [String(desde), 'a', String(posicion)]).map((palabra, i) =>
        letra(palabra, 1.65, [(desde + i - enMedio) * PASO, 0], { letra: 'interfaz' }),
      ),
    },
  );
  return [tabla, laChapa(tabla, punto(xDe(posicion), subeDeLaTabla(bit), alto + GRUESO.tabla), guarda)];
}

/** En la 0 no se escribe nunca. Si a alguien se le ocurre, no tiene renglón y va en el de abajo. */
function laCero(estado: Estado): readonly Solido[] {
  if (estado.enLaCero === null) return [];
  const [sube, alto] = [subeDeLaTabla(0), TABLERO + HUECO + COGIDA];
  const tabla = caja(
    'tabla-0',
    'casillas',
    punto(xDe(0), sube, alto),
    [PASO - 0.16, GRUESO.tabla, RENGLON.tabla],
    'papel',
    { giro, luz: luzDe(estado, 'tabla-0') },
  );
  return [tabla, laChapa(tabla, punto(xDe(0), sube, alto + GRUESO.tabla), estado.enLaCero)];
}

const lasTablas = (estado: Estado): readonly Solido[] => [
  ...estado.guarda.flatMap((guarda, i) => unaTabla(estado, i + 1, guarda)),
  ...laCero(estado),
];

/** Una placa por cada vez que se ha contado. */
const losNumeros = (estado: Estado): readonly Solido[] =>
  estado.numeros.map((numero, i) => {
    const posicion = i + 1;
    const id = `numero-${String(posicion)}`;
    const placas = Math.max(1, estado.veces[posicion] ?? 1);
    return caja(
      id,
      'numeros',
      punto(xDe(posicion), NUMERO.sube, TABLERO),
      [PASO - 0.3, GRUESO.numero + 0.5 * (placas - 1), NUMERO.fondo],
      GRIS.material,
      {
        ...{ giro, tono: GRIS.tono, ejemplar: String(posicion), luz: luzDe(estado, id) },
        impresos: numero === null ? [] : [letra(enTexto(numero), 1.6)],
      },
    );
  });

/** Cuatro listones alrededor de una columna. Corren por entre las letras. */
function elMarco({ mira }: Estado): readonly Solido[] {
  const [x, desde, hastaDonde] = [xDe(mira), DELANTE + 0.2, DETRAS - 0.2];
  const liston = (lado: string, en: V3, mide: V3): Solido =>
    caja(`marco-${lado}`, 'cuenta', en, mide, 'oro', { giro });
  return [
    ...[-1, 1].map((lado) =>
      liston(
        lado < 0 ? 'izquierda' : 'derecha',
        punto(x + (lado * PASO) / 2, (desde + hastaDonde) / 2, TABLERO),
        [0.2, GRUESO.marco, hastaDonde - desde],
      ),
    ),
    ...[desde, hastaDonde].map((sube, cual) =>
      liston(cual === 0 ? 'delante' : 'detras', punto(x, sube, TABLERO), [PASO + 0.2, GRUESO.marco, 0.2]),
    ),
  ];
}

/** Un renglón que empieza siempre en el mismo sitio, mida lo que mida. La letra ocupa siete décimas del sitio que se le guarda. */
const desdeAhi = (texto: string, x: number, mas: Pick<Impreso, 'letra'> = {}): Impreso =>
  letra(texto, TIRA.cuerpo, [x + 0.35 * anchoDeLetra(texto, TIRA.cuerpo), 0], mas);

/** Lo que se pide, a la izquierda, y lo que se lleva. Está delante del tablero, y es tan larga como él. */
const laTira = (estado: Estado): Solido =>
  caja('cuenta', 'cuenta', punto(0, TIRA.sube), [LARGO + 0.5, TABLERO, TIRA.fondo], 'papel', {
    giro,
    impresos: [
      desdeAhi(estado.pide, 1.1 - LARGO / 2, { letra: 'interfaz' }),
      ...(estado.cuenta === '' ? [] : [desdeAhi(estado.cuenta, 14 - LARGO / 2)]),
    ],
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  elTablero(),
  ...losUnos(estado),
  ...lasTablas(estado),
  ...losNumeros(estado),
  laTira(estado),
  ...elMarco(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRADA);

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
