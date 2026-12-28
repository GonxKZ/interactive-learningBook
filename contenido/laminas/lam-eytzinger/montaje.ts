/**
 * Dos arrays en dos atriles, uno detrás de otro, con las mismas quince claves. El de atrás está en orden. El de delante va
 * por pisos, y los pisos son peldaños. Al colocar las claves, cada ficha baja de un atril al otro. Al levantar el de
 * delante pasa lo contrario: las fichas suben entre los dos y se quedan en forma de árbol, cada una debajo de su sitio en
 * el array ordenado.
 */
import { atril, caja, conCamara, dePie, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { clavesHasta, pisoDe, POR_LINEA, porPisos, QUINCE, REPOSO } from './casos.ts';
import type { Estado } from './casos.ts';

export { estadoDelPaso, porPisos, REPOSO } from './casos.ts';

const CASILLAS = POR_LINEA;
const PISOS = ['uno', 'dos', 'tres', 'cuatro'] as const;

/* ---- Las medidas ---- */

const PASO = 1.8;
const LARGO = CASILLAS * PASO;
const FICHA = { ancho: 1.6, alto: 0.4 } as const;
const CASILLA = { alto: 0.25, fondo: 1.8 } as const;
const TABLA = 0.35;
/** Lo que se levanta cada peldaño del array por pisos. El primer piso es el más alto. */
const PELDANO = 0.42;

/** El de atrás está en alto, para que quepa el árbol entre los dos. */
const DE_ATRAS = { fondo: 2.6, sube: 1.3 } as const;
const DE_DELANTE = { fondo: 3.7, casillas: 2.45, numeros: 0.85 } as const;
const DE_LA_LINEA = { fondo: 2.1, sube: 1.1 } as const;
/** El de lo que se busca, por encima de los arcos. */
const CARTEL = { ancho: 1.9, alto: 1.5, sube: 2.1, delante: 1.1 } as const;
const atras = atril([0, 8.6, -5.2]);
const delante = atril([0, 0.6, 4]);
const abajo = atril([0, 0, 8.2]);
const { giro } = delante;

const xDe = (sitio: number): number => (sitio - (CASILLAS - 1) / 2) * PASO;
const alturaDe = (casilla: number): number => TABLA + (casilla === 0 ? 0 : (3 - pisoDe(casilla)) * PELDANO);

/** En el array ordenado, en el de pisos y en el árbol que se forma entre los dos. */
const enOrden = (clave: number, sube = 0, encima = 0): V3 =>
  atras.punto(xDe(clave / 2 - 0.5), DE_ATRAS.sube + sube, TABLA + CASILLA.alto + encima);
const enSuPiso = (casilla: number): V3 =>
  delante.punto(xDe(casilla), DE_DELANTE.casillas, alturaDe(casilla) + CASILLA.alto);
/** Por detrás de la ficha, para que los arcos no pasen por encima de su número. */
const detrasDe = (casilla: number): V3 =>
  delante.punto(xDe(casilla), DE_DELANTE.casillas + 0.85, alturaDe(casilla) + CASILLA.alto + 0.1);
function enElArbol(clave: number, piso: number): V3 {
  const [x] = enOrden(clave);
  return [x, 8.5 - 1.25 * piso, -2.6 + 0.5 * piso];
}

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
/** De cada búsqueda se mira una clave por piso: la del primero siempre, las del segundo una vez de cada dos, y así. */
const calorDe = ({ calor }: Estado, piso: number): number => (calor ? 0.5 ** piso : 0);
const piezaDe = (casilla: number): string =>
  casilla === 0 ? 'pisos' : `pisos/${PISOS[pisoDe(casilla)] ?? 'uno'}`;

/* ---- Lo que se ve ---- */

/**
 * El array ordenado. La clave que se mira primero es la única que se mira en todas las búsquedas. Mientras una ficha sigue
 * aquí, el número se lee en ella.
 */
const elOrdenado = (estado: Estado): readonly Solido[] => {
  const { cuantas, porColocar, saltos } = estado;
  const primera = porPisos(cuantas)[1];
  return [
    caja(
      'tabla-de-atras',
      'orden',
      atras.punto(0, DE_ATRAS.fondo / 2),
      [LARGO, TABLA, DE_ATRAS.fondo],
      'carton',
      { giro },
    ),
    ...clavesHasta(cuantas).map((clave) =>
      caja(
        `en-orden-${String(clave)}`,
        clave === primera ? 'orden/centro' : 'orden',
        atras.punto(xDe(clave / 2 - 0.5), DE_ATRAS.sube, TABLA),
        [PASO - 0.14, CASILLA.alto, CASILLA.fondo],
        clave === primera ? 'oro' : 'papel',
        {
          ...{ giro, luz: luzDe(estado, `en-orden-${String(clave)}`) },
          impresos: porColocar.includes(clave) ? [] : [letra(String(clave), 1.3)],
        },
      ),
    ),
    // De cada clave que se mira a la siguiente, por detrás de los números.
    ...saltos.slice(1).map((clave, lugar): Solido => ({
      ...{ id: `salto-${String(lugar + 1)}`, pieza: 'orden', forma: 'hilo', material: 'cobre', luz: 1 },
      ...{ en: enOrden(saltos[lugar] ?? clave, 0.85, 0.1), hasta: enOrden(clave, 0.85, 0.1) },
      ...{ radio: 0.13, arco: 0.5 + 0.12 * Math.abs(clave - (saltos[lugar] ?? clave)) },
    })),
    ...[-1, 1].map((lado): Solido => {
      const [x, y, z] = atras.punto((lado * LARGO) / 2 - lado * 1.2, DE_ATRAS.fondo / 2);
      return {
        ...{ id: lado < 0 ? 'pie-izquierdo' : 'pie-derecho', pieza: 'orden', forma: 'cilindro' },
        ...{ en: [x, 0, z - 0.4], mide: [0.45, y, 0.45], material: 'aluminio' },
      };
    }),
  ];
};

/** Los peldaños del array por pisos, con el número de cada casilla delante. */
const losPeldanos = (estado: Estado): readonly Solido[] => {
  const casillas = porPisos(estado.cuantas);
  return [
    caja(
      'tabla-de-delante',
      'pisos',
      delante.punto(0, DE_DELANTE.fondo / 2),
      [LARGO + 0.4, TABLA, DE_DELANTE.fondo],
      'carton',
      {
        giro,
        impresos: casillas.map((_, casilla) =>
          letra(String(casilla), 1.22, [xDe(casilla), DE_DELANTE.fondo / 2 - DE_DELANTE.numeros], {
            ...(casilla === 0 && { tinta: 'claro' }),
          }),
        ),
      },
    ),
    ...casillas.map((_, casilla) =>
      caja(
        `casilla-${String(casilla)}`,
        piezaDe(casilla),
        delante.punto(xDe(casilla), DE_DELANTE.casillas, TABLA),
        [PASO - 0.1, alturaDe(casilla) - TABLA + CASILLA.alto, CASILLA.fondo],
        casilla === 0 ? 'carton' : 'papel',
        {
          ...{ giro, tono: casilla === 0 ? -0.4 : -0.1 * pisoDe(casilla) },
          luz: luzDe(estado, `casilla-${String(casilla)}`),
        },
      ),
    ),
  ];
};

/** Las fichas. Cada una es la misma en los dos arrays, y va de uno a otro. */
const lasFichas = (estado: Estado): readonly Solido[] =>
  porPisos(estado.cuantas).flatMap((clave, casilla): readonly Solido[] => {
    if (clave === null) return [];
    const en = estado.porColocar.includes(clave) ? enOrden(clave) : enSuPiso(casilla);
    const [ax, ay, az] = enElArbol(clave, pisoDe(casilla));
    const id = `ficha-${String(clave)}`;
    return [
      {
        ...{ id, pieza: piezaDe(casilla), forma: 'cilindro', en, giro, material: 'papel' },
        mide: [FICHA.ancho, FICHA.alto, FICHA.ancho],
        impresos: [letra(String(clave), 1.25)],
        luz: Math.max(
          luzDe(estado, id),
          calorDe(estado, pisoDe(casilla)),
          estado.camino.includes(casilla) ? 0.45 : 0,
        ),
        aparte: [ax - en[0], ay - en[1], az - en[2]],
        turno: (3 - pisoDe(casilla)) / 4,
      },
    ];
  });

/** De cada casilla a las dos que le siguen, por encima. Es la cuenta, y no está escrita en ninguna parte. */
const losArcos = (estado: Estado): readonly Solido[] => {
  const casillas = porPisos(estado.cuantas);
  const puesta = (casilla: number): boolean => !estado.porColocar.includes(casillas[casilla] ?? 0);
  return casillas.flatMap((clave, casilla): readonly Solido[] => {
    if (clave === null || casilla < 2) return [];
    const padre = Math.floor(casilla / 2);
    const id = `arco-${String(casilla)}`;
    const visto = estado.camino.includes(casilla);
    const desde = detrasDe(padre);
    const tendido = puesta(padre) && puesta(casilla);
    return [
      {
        ...{ id, pieza: piezaDe(casilla), forma: 'hilo', material: 'cobre' },
        ...{ en: desde, hasta: tendido ? detrasDe(casilla) : desde, radio: visto ? 0.13 : 0.06 },
        ...{ arco: tendido ? 0.6 + 0.14 * (casilla - padre) : 0, luz: visto ? 1 : 0 },
      } satisfies Solido,
    ];
  });
};

/** La línea que se pide cuatro pasos antes: las dieciséis casillas que habría cuatro pisos más abajo. */
const laLinea = (estado: Estado): readonly Solido[] => {
  const { desde, pide } = estado.linea;
  // Entre el número de la casilla que pide y el de la anterior, sin tapar ninguno.
  const x = xDe((pide ?? 1) - 0.5);
  return [
    caja(
      'linea',
      'linea',
      abajo.punto(0, DE_LA_LINEA.fondo / 2),
      [LARGO + 0.4, TABLA, DE_LA_LINEA.fondo],
      'resina',
      { giro, luz: luzDe(estado, 'linea') },
    ),
    ...Array.from({ length: CASILLAS }, (_, lugar) =>
      caja(
        `de-la-linea-${String(lugar)}`,
        'linea',
        abajo.punto(xDe(lugar), DE_LA_LINEA.sube, TABLA),
        [PASO - 0.14, 0.12, 1.5],
        'aluminio',
        {
          ...{ giro, luz: luzDe(estado, `de-la-linea-${String(lugar)}`) },
          impresos: [letra(String(desde + lugar), 1.22)],
        },
      ),
    ),
    ...flecha(
      'pide',
      'linea',
      delante.punto(x, DE_DELANTE.casillas - 0.9, TABLA + 0.1),
      abajo.punto(x, DE_LA_LINEA.fondo - 0.25, TABLA),
      { tendida: pide !== null, arco: 0.6, radio: 0.13 },
      { luz: luzDe(estado, 'pide') },
    ),
  ];
};

/**
 * Lo que se busca, en un cartel que va de casilla en casilla. Si la casilla no existe, el cartel cae donde estaría: en lo
 * que sobra de la tabla o delante de la fila de abajo.
 */
function loQueSeBusca({ busca, cuantas, linea }: Estado): readonly Solido[] {
  if (busca === null) return [];
  const { x: numero, en, piso } = busca;
  const pieza = `pisos/${PISOS[piso] ?? 'uno'}`;
  const caido = en > cuantas;
  const dondeEstaria =
    en > QUINCE
      ? abajo.punto(xDe(en - linea.desde), -CARTEL.delante)
      : delante.punto(xDe(en), DE_DELANTE.numeros, TABLA);
  const [x, y, z] = caido ? dondeEstaria : detrasDe(en);
  const sube = caido ? 0.05 : CARTEL.sube;
  const grueso = caido ? 0.05 : 0.2;
  return [
    {
      ...{ id: 'busca/palo', pieza, forma: 'cilindro', material: 'aluminio' },
      ...{ en: [x, y, z], mide: [grueso, sube, grueso] },
    },
    dePie('busca', pieza, [x, y + sube, z], [CARTEL.ancho, CARTEL.alto, 0.3], 'oro', {
      ...{ renglones: [String(numero)], cuerpo: 1.35, echada: 35, luz: 1 },
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elOrdenado(estado),
  ...losPeldanos(estado),
  ...lasFichas(estado),
  ...losArcos(estado),
  ...loQueSeBusca(estado),
  ...laLinea(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 34 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
