/**
 * Una línea de L pasa por una máquina de clasificar. Al fondo están los 57 estados del autómata, y delante de ellos corre
 * un carril con la cabeza que lee y la marca del último sitio bueno. En medio, los caracteres. Delante hay un surco por
 * clase, en el orden de las reglas, y cada ficha cae en el suyo justo debajo de sus letras. Las dos `y` acaban en el
 * mismo surco, y por el camino han encendido el mismo estado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, enCuesta, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CLASES, delCaso, PASOS, REPOSO } from './casos.ts';
import type { Clase, Estado, Ficha } from './casos.ts';

export { REPOSO };
export const estadoDelPaso = delCaso satisfies EstadoDelPaso<Estado>;

/** Los estados en los que lo leído todavía no es ninguna ficha. En los otros 47, sí. */
export const NO_VALEN: ReadonlySet<number> = new Set([0, 2, 3, 23, 24, 25, 26, 27, 45, 49]);
const ESTADOS = 57;

const SUELO = 0.4;
/** Un carácter ocupa lo mismo en la línea y en su ficha, y así cada ficha queda debajo de sus letras. */
const PASO = 1.6;
/** Los que tiene la línea del principio. Las demás empiezan en el mismo sitio y acaban antes. */
const CARACTERES = 31;
const CUERPO = 2.63;
/** Con menos, en un teléfono la línea se quedaría sin letras por su lado de la derecha, que está más lejos. */
const CUERPO_DE_LA_LINEA = 2.82;
const columna = (n: number): number => (n - (CARACTERES - 1) / 2) * PASO;
const ANCHO = CARACTERES * PASO;

/** El carácter que tiene delante la cabeza: el último que ha mirado, encajara o no. */
export function cabezaDe({ linea, cortados, lee }: Estado): number {
  if (lee === undefined) return cortados === 0 ? 0 : linea.texto.length - 1;
  const leidos = lee.camino.length - 1;
  return lee.desde + leidos - (lee.para === true || leidos === 0 ? 0 : 1);
}
/** Detrás de cuántos caracteres ha habido una ficha que valía. La última es la buena. */
export function marcasDe({ cortados, lee }: Estado): readonly number[] {
  if (lee === undefined || (lee.camino.length === 1 && lee.para !== true))
    return cortados === 0 ? [] : [cortados];
  // Mientras no se sale de un estado la marca solo se corre, y se queda la última.
  return lee.camino.flatMap((estado, i) =>
    i > 0 && !NO_VALEN.has(estado) && lee.camino[i + 1] !== estado ? [lee.desde + i] : [],
  );
}

function linea(estado: Estado): readonly Solido[] {
  const { linea: esta, cortados, lee, habla, dice } = estado;
  const cabeza = cabezaDe(estado);
  const enSuFicha = (i: number): boolean =>
    esta.sueltos.includes(i) ||
    esta.fichas.some(({ desde, texto }) => i >= desde && i < desde + texto.length);
  const luzDe = (i: number, hueco: boolean): number => {
    // Hablando de los huecos se encienden todos, y si se están leyendo, los leídos.
    if (hueco && habla === 'huecos') return lee === undefined || (i >= lee.desde && i <= cabeza) ? 1 : 0;
    if (dice !== undefined && habla === 'texto') return esta.sueltos.includes(i) ? 1 : 0;
    if (i < cortados || lee === undefined) return 0;
    if (i === cabeza) return 1;
    return i >= lee.desde && i < cabeza ? 0.35 : 0;
  };
  const tejas = Array.from(esta.texto, (signo, i): Solido => {
    const hueco = !enSuFicha(i);
    const cortado = i < cortados;
    // Lo cortado se hunde, y los huecos del todo: no dan ninguna ficha.
    const alto = cortado ? (hueco ? 0.12 : 0.55) : 1.1;
    return caja(
      `letra-${String(i)}`,
      hueco ? 'huecos' : 'texto',
      [columna(i), SUELO, 0],
      [PASO - 0.1, alto, 2.7],
      hueco && cortado ? 'carton' : 'papel',
      {
        tono: hueco && cortado ? -0.35 : 0,
        luz: luzDe(i, hueco),
        impresos: signo === ' ' ? [] : [letra(signo, CUERPO_DE_LA_LINEA)],
      },
    );
  });
  return [bandeja('bandeja-de-la-linea', 'texto', tejas, { margen: 0.35, grosor: SUELO }), ...tejas];
}

const COLUMNAS = 19;
/**
 * Los estados por los que se pasa en algún caso tienen un sitio pensado para que se siga el camino: del 0 salen hacia la
 * izquierda los de las palabras, y hacia la derecha, los de los números y los símbolos. Los demás llenan lo que queda,
 * por su número. El sitio en el tablero no quiere decir nada.
 */
const ELEGIDOS: ReadonlyMap<number, readonly [fila: number, columna: number]> = new Map([
  [0, [1, 7]],
  [1, [2, 6]],
  [4, [0, 7]],
  [3, [0, 8]],
  [20, [1, 5]],
  [37, [1, 3]],
  [17, [1, 1]],
  [31, [2, 1]],
  [12, [2, 3]],
  [21, [2, 5]],
  [18, [0, 5]],
  [34, [0, 3]],
  [36, [0, 1]],
  [9, [1, 9]],
  [24, [1, 11]],
  [39, [1, 13]],
  [25, [0, 11]],
  [10, [0, 9]],
  [8, [2, 9]],
  [5, [2, 11]],
]);
const OCUPADOS = new Set([...ELEGIDOS.values()].map(([fila, col]) => fila * COLUMNAS + col));
const LIBRES = Array.from({ length: ESTADOS }, (_, i) => i).filter((i) => !OCUPADOS.has(i));
const SITIOS: readonly (readonly [fila: number, columna: number])[] = Array.from(
  { length: ESTADOS },
  (_, estado) => estado,
).map((estado, _, todos) => {
  const elegido = ELEGIDOS.get(estado);
  if (elegido !== undefined) return elegido;
  const sitio = LIBRES[todos.filter((otro) => otro < estado && !ELEGIDOS.has(otro)).length] ?? 0;
  return [Math.floor(sitio / COLUMNAS), sitio % COLUMNAS];
});
const clavija = (estado: number): V3 => {
  const [fila, col] = SITIOS[estado] ?? [0, 0];
  return [(col - (COLUMNAS - 1) / 2) * 2.65, SUELO, -9.1 + fila * 2.5];
};

function automata(estado: Estado): readonly Solido[] {
  const { lee, vuelve } = estado;
  const camino = lee?.camino ?? [];
  const ahora = camino.at(-1);
  const cabeza = columna(cabezaDe(estado));
  const sube = { aparte: [0, 1.5, -2], turno: 0 } as const;
  const altoDe = (cual: number): number => (NO_VALEN.has(cual) ? 0.45 : 0.9);
  const clavijas = Array.from({ length: ESTADOS }, (_, cual): Solido => {
    const pisado = camino.includes(cual);
    return caja(
      `estado-${String(cual)}`,
      'automata',
      clavija(cual),
      [2.5, altoDe(cual), 2.15],
      pisado ? 'papel' : 'carton',
      {
        ...sube,
        luz: pisado ? (cual === ahora ? 1 : 0.4) : 0,
        impresos: pisado ? [letra(String(cual), 2.2)] : [],
      },
    );
  });
  const enLaTapa = (cual: number, corre: number): V3 => {
    const [x, y, z] = clavija(cual);
    return [x + corre, y + altoDe(cual), z - 0.85];
  };
  const pasos = camino.slice(1).map((cual, i): readonly [number, number] => [camino[i] ?? 0, cual]);
  const distintos = [...new Map(pasos.map((paso) => [paso.join('-'), paso])).values()];
  const saltos = distintos.flatMap(([antes, luego]) => {
    const lado = Math.sign(clavija(luego)[0] - clavija(antes)[0]);
    // Quien se queda en el mismo estado da la vuelta por encima. En la misma columna se va por la derecha.
    const [sale, llega] = antes === luego ? [-0.8, 0.8] : lado === 0 ? [1, 1] : [lado * 0.95, -lado * 0.95];
    return flecha(
      `salto-${String(antes)}-${String(luego)}`,
      'automata',
      enLaTapa(antes, sale),
      enLaTapa(luego, llega),
      { arco: antes === luego ? 0.9 : 1.3 },
      sube,
    );
  });
  const marcas = marcasDe(estado);
  const buena = marcas.at(-1);
  const enLaLinea = (x: number): V3 => [x, SUELO + 1.2, -1.1];
  return [
    bandeja('tablero', 'automata', clavijas, { margen: 0.35, grosor: SUELO }, sube),
    ...clavijas,
    ...saltos,
    caja('carril', 'automata', [0, 0, -2.35], [ANCHO + 0.7, 0.7, 0.5], 'carton', { ...sube, tono: -0.3 }),
    caja('cabezal', 'automata', [cabeza, 0.7, -2.35], [1, 0.7, 0.9], 'papel', {
      ...sube,
      luz: camino.length > 0 ? 0.8 : 0,
    }),
    ...marcas.map((detras, i) =>
      caja(
        `marca-${String(i)}`,
        'ultimo-bueno',
        [columna(detras) - PASO / 2, 0.7, -0.5],
        [0.2, detras === buena ? 1.4 : 1.1, 4.2],
        'papel',
        {
          tono: -0.3,
          luz: detras === buena && camino.length > 0 ? 1 : 0,
          aparte: [0, 2.5, 0],
          turno: 0.3,
        },
      ),
    ),
    ...(vuelve === true && buena !== undefined
      ? flecha('vuelta', 'ultimo-bueno', enLaLinea(cabeza), enLaLinea(columna(buena) - PASO / 2), {
          arco: 1.6,
          radio: 0.14,
        })
      : []),
  ];
}

const HONDO = 2.8;
const enZ = (clase: Clase): number => 3.8 + CLASES.indexOf(clase) * HONDO;
/** Donde se apoya lo que dice L, delante de todos los surcos y sin tapar el último. */
const DELANTE = enZ('símbolo') + 10.2;
/** Los surcos asoman por la izquierda para llevar su nombre, y así ninguna ficha le cae encima. */
const ASOMA = 5;
/** Lo que ocupa cada nombre, en cuerpos. Con esto empiezan todos en el mismo sitio. */
const ROTULOS: Readonly<Record<Clase, number>> = {
  reservada: 3.57,
  nombre: 2.75,
  entero: 2.31,
  real: 1.35,
  símbolo: 2.86,
};
const anchoDe = (texto: string): number => texto.length * PASO - 0.2;
const sitioDe = ({ desde, texto }: Pick<Ficha, 'desde' | 'texto'>, clase: Clase): V3 => [
  columna(desde + (texto.length - 1) / 2),
  SUELO,
  enZ(clase),
];

/** De lo que hay delante de una ficha a la ficha: es lo que mira la gramática para entenderla. */
function mirada(de: Ficha, a: Ficha, aparte: Pick<Solido, 'aparte' | 'turno'>): readonly Solido[] {
  const [x, y, z] = sitioDe(de, de.clase);
  const [hastaX, , hastaZ] = sitioDe(a, a.clase);
  const [sale, llega]: readonly [V3, V3] =
    z === hastaZ
      ? [
          [x + anchoDe(de.texto) / 2 - 0.3, y + 0.8, z - 0.7],
          [hastaX - anchoDe(a.texto) / 2 + 0.3, y + 0.8, z - 0.7],
        ]
      : z > hastaZ
        ? [
            [x, y + 0.8, z - 0.9],
            [hastaX, y + 0.5, hastaZ + 1.25],
          ]
        : [
            [x, y + 0.8, z + 0.9],
            [hastaX, y + 0.8, hastaZ - 0.95],
          ];
  return flecha(`mira-${String(a.desde)}`, a.pieza, sale, llega, { arco: 0.8, radio: 0.12 }, aparte);
}

/** Una frase partida por el espacio que deja los dos renglones más parecidos. */
function enDosRenglones(frase: string): readonly [string, string] {
  const deSobra = (corte: number): number => Math.abs(corte - frase.length / 2);
  const [corte = frase.length] = Array.from(frase.matchAll(/ /gu), ({ index }) => index).toSorted(
    (a, b) => deSobra(a) - deSobra(b),
  );
  return [frase.slice(0, corte), frase.slice(corte + 1)];
}
/** Lo que dice L, en un letrero inclinado hacia quien lee, con su pie detrás. */
function aviso(pieza: string, dice: string): readonly Solido[] {
  const renglones = enDosRenglones(dice);
  // Esta letra ocupa menos de medio cuerpo por carácter, contando los espacios.
  const ancho = Math.max(...renglones.map((uno) => uno.length)) * 0.43 * CUERPO + 2.4;
  const letrero = caja('aviso', pieza, [0, 0.3, DELANTE], [ancho, 0.3, 6.4], 'papel', {
    luz: 0.6,
    impresos: renglones.map((uno, i) => letra(uno, CUERPO, [0, i * 2.9 - 1.45], { letra: 'interfaz' })),
  });
  return [
    enCuesta(letrero),
    caja('pie-del-aviso', pieza, [0, 0, DELANTE - 4.2], [ancho * 0.6, 2.7, 0.4], 'aluminio'),
  ];
}

function surcos({ linea: esta, cortados, habla, luces, empate, mira, dice }: Estado): readonly Solido[] {
  const cae = { aparte: [0, 1.7, 1.3], turno: 0.6 } as const;
  const suelos = CLASES.map((clase) =>
    caja(
      `surco-${clase}`,
      'fichas',
      [-ASOMA / 2, 0, enZ(clase)],
      [ANCHO + 0.7 + ASOMA, SUELO, HONDO - 0.2],
      'carton',
      {
        impresos: [
          letra(clase, CUERPO, [(ROTULOS[clase] * CUERPO - ANCHO - ASOMA) / 2 + 1.25, 0], {
            letra: 'interfaz',
          }),
        ],
      },
    ),
  );
  const encendida = ({ desde, pieza }: Ficha): boolean =>
    luces === undefined ? habla === 'fichas' || habla === pieza : luces.includes(desde);
  const fichas = esta.fichas
    .filter(({ desde, texto }) => desde + texto.length <= cortados)
    .flatMap((ficha): readonly Solido[] => {
      const { desde, texto, clase, pieza } = ficha;
      const en = sitioDe(ficha, clase);
      const luz = encendida(ficha) ? 1 : 0;
      return [
        caja(`ficha-${String(desde)}`, pieza, en, [anchoDe(texto), 0.8, 2.25], 'papel', {
          ...cae,
          luz,
          impresos: [letra(texto, CUERPO)],
        }),
        ...flecha(
          `caida-${String(desde)}`,
          pieza,
          [en[0], SUELO + 0.5, 1.2],
          [en[0], SUELO + 0.8, en[2] - 1.05],
          // En reposo no cae ninguna: están todas en su surco.
          { arco: 0.6, tendida: habla !== undefined && luz === 1 },
          cae,
        ),
      ];
    });
  const la = (cual: number): Ficha | undefined => esta.fichas.find(({ desde }) => desde === cual);
  return [
    ...suelos,
    ...fichas,
    ...(empate === true
      ? [
          // Lo que habría salido con la otra regla, sin levantar.
          caja(
            'empate',
            'reservada-si',
            sitioDe({ desde: 4, texto: 'si' }, 'nombre'),
            [anchoDe('si'), 0.1, 2.25],
            'carton',
            { tono: -0.25, impresos: [letra('si', CUERPO)] },
          ),
        ]
      : []),
    ...mira.flatMap(([de, a]) => {
      const [suya, otra] = [la(de), la(a)];
      return suya === undefined || otra === undefined ? [] : mirada(suya, otra, cae);
    }),
    ...(dice === undefined ? [] : aviso(habla ?? 'fichas', dice)),
  ];
}

const todos = (estado: Estado): readonly Solido[] => [
  ...automata(estado),
  ...linea(estado),
  ...surcos(estado),
];
/** Una en cada recorrido: si se calculara en cada paso, la lámina daría saltos. Lo que dice L va delante y pide sitio. */
const MIRAR = { grados: -10, altura: 50 } as const;
const { pose: POSE } = conCamara(todos(REPOSO), MIRAR);
const { pose: CON_LO_QUE_DICE } = conCamara(
  todos(
    Object.values(PASOS)
      .flat()
      .find(({ dice }) => dice !== undefined) ?? REPOSO,
  ),
  MIRAR,
);
export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: estado.amplio === true ? CON_LO_QUE_DICE : POSE,
  solidos: todos(estado),
});
