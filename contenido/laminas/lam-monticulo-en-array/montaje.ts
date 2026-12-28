/**
 * Dos montículos con los mismos doce números. Cada uno son dos cosas: delante, el array, y detrás, un armazón de alambre con
 * forma de árbol. Los números son fichas posadas en el armazón. Al despiezarlo caen todas en su casilla, y el armazón se
 * queda vacío: el árbol no está guardado en ninguna parte, sale de la cuenta que hay escrita delante.
 */
import { atril, caja, conCamara, letra } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CASILLAS, LOS_DOS, padreDe, REPOSO } from './casos.ts';
import type { Cual, Estado } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/* ---- Las medidas ---- */

const PASO = 1.72;
const LARGO = CASILLAS * PASO;
const LADO: Readonly<Record<Cual, number>> = { dos: -1, cuatro: 1 };
const xDe = (cual: Cual): number => LADO[cual] * (LARGO / 2 + 1.5);

/** Todo está en cuesta. Tumbada, la letra se vería a la mitad de alto. */
const TABLA = { alto: 0.35, fondo: 5.4 } as const;
const { giro, punto } = atril([0, 0, 6]);
/** Lo que sube cada renglón del array desde el borde de delante. */
const RENGLON = { cuenta: 0.9, numeros: 2.5, casillas: 4.15 } as const;
const CASILLA = { alto: 0.3, fondo: 1.9 } as const;
const FICHA = { ancho: 1.82, alto: 0.45 } as const;
/** Lo que mide la letra: lo justo para que en un teléfono se lea entera, porque lo que no llega a leerse no se pinta. */
const LETRA = { ficha: 1.66, casilla: 1.55, posicion: 1.53, cuenta: 1.5 } as const;

/** Las puntas del armazón: la de atrás es la raíz, que es también la más alta. */
const ATRAS = -6.6;
const DELANTE = -0.2;
const ALTURA = 3.6;
/** El armazón cuelga de un mástil, y así el atril no tapa el último piso. */
const SUELO = 3;

/** El piso de cada casilla, contando desde la raíz. */
function pisoDe(casilla: number, cual: Cual): number {
  let piso = 0;
  for (let aqui = casilla; aqui > 0; aqui = padreDe(aqui, cual)) piso += 1;
  return piso;
}

/** El primer hueco de cada piso del de dos, y los huecos que hay en él. Van repartidos por igual. */
const enElDeDos = (casilla: number): number => {
  const deEsePiso = 2 ** pisoDe(casilla, 'dos');
  return ((casilla - deEsePiso + 1.5) / deEsePiso - 0.5) * LARGO;
};

/** En el de cuatro solo tienen hijos los dos primeros, así que a los otros les basta con su sitio. */
const enElDeCuatro = (casilla: number): number => {
  const columna = casilla > 4 ? casilla - 5 : ({ 0: 5.2, 1: 1.5, 2: 5.4, 3: 8.4, 4: 9.9 }[casilla] ?? 0);
  return ((columna + 0.5) / 10.9 - 0.5) * LARGO;
};

/** Donde se posa la ficha de una casilla en el armazón. */
function enElArmazon(casilla: number, cual: Cual): V3 {
  const pisos = cual === 'dos' ? 3 : 2;
  const baja = pisoDe(casilla, cual) / pisos;
  const x = cual === 'dos' ? enElDeDos(casilla) : enElDeCuatro(casilla);
  return [xDe(cual) + x, SUELO + ALTURA * (1 - baja), ATRAS + (DELANTE - ATRAS) * baja];
}

const enElArray = (casilla: number, cual: Cual, encima = 0): V3 =>
  punto(xDe(cual) + (casilla - (CASILLAS - 1) / 2) * PASO, RENGLON.casillas, TABLA.alto + encima);

/* ---- Lo que se ve ---- */

const PISOS = {
  dos: ['raiz', 'segundo', 'tercero', 'ultimo'],
  cuatro: ['raiz', 'hermanos', 'nietos'],
} as const;
const piezaDe = (casilla: number, cual: Cual): string =>
  `${cual}/${PISOS[cual][pisoDe(casilla, cual)] ?? 'raiz'}`;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
const TODAS = Array.from({ length: CASILLAS }, (_, casilla) => casilla);

function mastil(cual: Cual): Solido {
  const [x, y, z] = enElArmazon(0, cual);
  return {
    ...{ id: `mastil-${cual}`, pieza: cual, forma: 'cilindro', material: 'aluminio' },
    ...{ en: [x, 0, z - 0.7], mide: [0.35, y - 0.1, 0.35] },
  };
}

/** Un aro por casilla, y un alambre a su padre. Todo cuelga de la raíz, que está en lo alto de un mástil. */
const armazon = (cual: Cual): readonly Solido[] => [
  mastil(cual),
  ...TODAS.flatMap((casilla): readonly Solido[] => {
    const [x, y, z] = enElArmazon(casilla, cual);
    const pieza = piezaDe(casilla, cual);
    const [px, py, pz] = enElArmazon(padreDe(casilla, cual), cual);
    return [
      {
        ...{ id: `aro-${cual}-${String(casilla)}`, pieza, forma: 'cilindro', material: 'aluminio' },
        ...{ en: [x, y - 0.12, z - 0.08], giro },
        mide: [FICHA.ancho + 0.2, 0.14, FICHA.ancho + 0.2],
      },
      ...(casilla === 0
        ? []
        : [
            {
              ...{ id: `alambre-${cual}-${String(casilla)}`, pieza, forma: 'hilo', material: 'aluminio' },
              ...{ en: [px, py - 0.2, pz - 0.15], hasta: [x, y - 0.2, z - 0.15], radio: 0.1 },
            } satisfies Solido,
          ]),
    ];
  }),
];

/** Las fichas. Una que se mueve es la misma en todos los pasos, y va de un sitio a otro. */
function lasFichas(estado: Estado, cual: Cual): readonly Solido[] {
  const { casillas, fuera, espera } = estado[cual];
  /** Al despiezarlo, cada una cae en su casilla. La que ha salido ya no tiene ninguna. */
  const ficha = (numero: number, casilla: number, en: V3, cae = true): Solido => {
    const id = `ficha-${cual}-${String(numero)}`;
    const [ax, ay, az] = enElArray(casilla, cual, CASILLA.alto);
    return {
      ...{ id, pieza: piezaDe(casilla, cual), forma: 'cilindro', en, material: 'papel' },
      ...{ mide: [FICHA.ancho, FICHA.alto, FICHA.ancho], giro },
      ...(cual === 'dos' && estado.mirados.includes(numero)
        ? { impresos: [], tono: -0.35 }
        : { impresos: [letra(String(numero), LETRA.ficha)] }),
      luz: luzDe(estado, id),
      ...(cae && { aparte: [ax - en[0], ay - en[1], az - en[2]], turno: casilla / CASILLAS }),
    };
  };
  const [rx, ry, rz] = enElArmazon(0, cual);
  const esperando = (casilla: number): V3 => {
    const [x, y, z] = enElArmazon(casilla, cual);
    return [x, y + 1.1, z];
  };
  return [
    ...casillas.flatMap((numero, casilla) =>
      numero === null ? [] : [ficha(numero, casilla, enElArmazon(casilla, cual))],
    ),
    ...(fuera === null ? [] : [ficha(fuera, 0, [rx - 3.4, ry + 0.7, rz + 0.6], false)]),
    ...(espera === null ? [] : [ficha(espera.numero, espera.casilla, esperando(espera.casilla))]),
  ];
}

const CUENTA: Readonly<Record<Cual, string>> = {
  dos: 'hijos de i: 2i+1 y 2i+2',
  cuatro: 'hijos de i: 4i+1 a 4i+4',
};

/** El array, con lo que hay en cada casilla y, debajo, cuál es cada una y dónde están sus hijas. */
function elArray(estado: Estado, cual: Cual): readonly Solido[] {
  const { casillas } = estado[cual];
  return [
    caja(
      `tabla-${cual}`,
      cual,
      punto(xDe(cual), TABLA.fondo / 2),
      [LARGO + 0.6, TABLA.alto, TABLA.fondo],
      'carton',
      {
        giro,
        impresos: [
          ...TODAS.map((casilla) =>
            letra(String(casilla), LETRA.posicion, [
              (casilla - (CASILLAS - 1) / 2) * PASO,
              TABLA.fondo / 2 - RENGLON.numeros,
            ]),
          ),
          letra(CUENTA[cual], LETRA.cuenta, [0, TABLA.fondo / 2 - RENGLON.cuenta]),
        ],
      },
    ),
    ...TODAS.map((casilla) => {
      const numero = casillas[casilla] ?? null;
      return caja(
        `casilla-${cual}-${String(casilla)}`,
        piezaDe(casilla, cual),
        enElArray(casilla, cual),
        [PASO - 0.12, CASILLA.alto, CASILLA.fondo],
        'papel',
        {
          giro,
          tono: numero === null ? -0.35 : -0.05,
          impresos: numero === null ? [] : [letra(String(numero), LETRA.casilla)],
        },
      );
    }),
  ];
}

/** De cada casilla a la de su padre, por detrás del array. Es lo que hace el programa, que no tiene ningún alambre. */
const losSaltos = ({ saltos: { cual, casillas } }: Estado): readonly Solido[] =>
  casillas.slice(1).map((padre, lugar): Solido => {
    const desde = casillas[lugar] ?? padre;
    const detras = (casilla: number): V3 =>
      punto(
        xDe(cual) + (casilla - (CASILLAS - 1) / 2) * PASO,
        RENGLON.casillas + 0.75,
        TABLA.alto + CASILLA.alto + 0.1,
      );
    return {
      ...{ id: `salto-${cual}-${String(desde)}`, pieza: piezaDe(desde, cual), forma: 'hilo' },
      ...{ material: 'cobre', luz: 1, en: detras(desde), hasta: detras(padre), radio: 0.14 },
      arco: 0.35 + 0.05 * (desde - padre),
    };
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...LOS_DOS.flatMap((cual) => [...armazon(cual), ...lasFichas(estado, cual), ...elArray(estado, cual)]),
  ...losSaltos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
