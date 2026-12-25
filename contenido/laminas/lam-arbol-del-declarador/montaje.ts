/**
 * Dos escaleras. Abajo está el nombre, y cada peldaño es una pieza de la declaración, en el orden en que se lee. En lo
 * alto de lo que hay hecho va un cartel con la línea de código, y en él aparecen, cada uno en su sitio, los trozos que
 * ya se han leído. Al revés, como en la norma, la escalera se va quitando desde arriba y en el cartel se junta el tipo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Torre = 'crear' | 'signal';
type Clase = 'nombre' | 'funcion' | 'puntero' | 'base';

interface Peldano {
  readonly pieza: string;
  readonly clase: Clase;
  readonly codigo: string;
}

const PELDANOS: Readonly<Record<Torre, readonly Peldano[]>> = {
  crear: [
    { pieza: 'nombre', clase: 'nombre', codigo: 'crear' },
    { pieza: 'recibe-int', clase: 'funcion', codigo: '(int)' },
    { pieza: 'puntero-dentro', clase: 'puntero', codigo: '*' },
    { pieza: 'recibe-double', clase: 'funcion', codigo: '(double)' },
    { pieza: 'puntero-fuera', clase: 'puntero', codigo: '*' },
    { pieza: 'base', clase: 'base', codigo: 'int const' },
  ],
  signal: [
    { pieza: 'nombre', clase: 'nombre', codigo: 'signal' },
    { pieza: 'parametros', clase: 'funcion', codigo: '(int, void (*)(int))' },
    { pieza: 'puntero', clase: 'puntero', codigo: '*' },
    { pieza: 'recibe', clase: 'funcion', codigo: '(int)' },
    { pieza: 'base', clase: 'base', codigo: 'void' },
  ],
};

/** Lo que no es un peldaño: los paréntesis que sujetan el asterisco de dentro y el punto y coma. */
type Trozo = number | '(' | ')' | ';';
/** La declaración en dos renglones, por trozos. Un número es el trozo de ese peldaño. */
const LINEA: Readonly<Record<Torre, readonly (readonly Trozo[])[]>> = {
  crear: [
    [5, 4],
    ['(', 2, 0, 1, ')', 3, ';'],
  ],
  signal: [
    [4, '(', 2, 0],
    [1, ')', 3, ';'],
  ],
};
/** El asterisco de dentro y la función a la que señala, en las dos. Entre ellos hacen falta los paréntesis. */
const [DE_DENTRO, SENALADA] = [2, 3] as const;

export interface Estado {
  readonly torre?: Torre;
  readonly va: 'subiendo' | 'bajando' | 'entera';
  readonly peldano: number;
}

export const REPOSO: Estado = { va: 'entera', peldano: 0 };
const pasosDeLa = (torre: Torre, va: Estado['va']): readonly Estado[] =>
  PELDANOS[torre].map((_, peldano) => ({ torre, va, peldano }));
export const estadoDelPaso = pasosDe<Estado>({
  'del-nombre-al-tipo': pasosDeLa('crear', 'subiendo'),
  'como-lo-cuenta-la-norma': pasosDeLa('crear', 'bajando').toReversed(),
  'signal-entera': pasosDeLa('signal', 'subiendo'),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const ANCHO = 18.4;
const HUELLA = 3.2;
const ALTO = 0.9;
/** Los de arriba están más lejos, y llevan la letra un poco mayor. */
const cuerpoDel = (peldano: number): number => 1.2 + peldano * 0.03;
const X: Readonly<Record<Torre, number>> = { crear: -10.2, signal: 10.2 };
/** Dónde empieza la escalera, delante. */
const PIE = 8;

const SE_LEE: Readonly<Record<Clase, string>> = {
  nombre: 'es…',
  funcion: 'función que devuelve…',
  puntero: 'un puntero a…',
  base: '',
};
const MATERIAL: Readonly<Record<Clase, Material>> = {
  nombre: 'resina',
  funcion: 'papel',
  puntero: 'cobre',
  base: 'estaño',
};
const LO_ULTIMO = { crear: 'un int constante', signal: 'nada' } as const;

const altoDel = (peldano: number): number => ALTO * (peldano + 1);
const ultimoDe = (torre: Torre): number => PELDANOS[torre].length - 1;
const enSuPeldano = (peldano: number): Mas => ({
  aparte: [0, peldano * 0.9, 0],
  turno: 0.2 + peldano * 0.12,
});

/** Si un trozo está ya en el cartel. Subiendo se va de dentro afuera, y bajando, de fuera adentro. */
function estaPuesto(torre: Torre, trozo: Trozo, { torre: mirada, va, peldano }: Estado): boolean {
  if (mirada !== torre || va === 'entera') return true;
  if (trozo === ';') return va === 'subiendo' && peldano === ultimoDe(torre);
  if (trozo === '(' || trozo === ')') return va === 'subiendo' ? peldano >= SENALADA : peldano <= DE_DENTRO;
  // Bajando se junta el tipo, y el nombre no es parte de él.
  return va === 'subiendo' ? trozo <= peldano : trozo >= peldano && trozo > 0;
}

const GRADOS = 54;
const RENGLON = 1.75;
const AIRE = 0.16;
const [SENO, COSENO] = [Math.sin((GRADOS * Math.PI) / 180), Math.cos((GRADOS * Math.PI) / 180)];

/** El cartel, echado hacia atrás y sujeto al canto del último peldaño que hay puesto. */
function cartel(torre: Torre, estado: Estado): readonly Solido[] {
  const { torre: mirada, va, peldano } = estado;
  const suya = mirada === torre && va !== 'entera';
  const en = suya ? peldano : ultimoDe(torre);
  const pieza = suya ? `${torre}/${PELDANOS[torre][en]?.pieza ?? ''}` : torre;
  const mas = enSuPeldano(en);
  const pie: V3 = [X[torre], SUELO + altoDel(en) - 0.2, PIE - (en + 0.5) * HUELLA - 0.1];
  /** Un punto del cartel: lo que corre a la derecha, lo que sube por él y lo que sobresale. */
  const lugar = (x: number, sube: number, sale: number): V3 => [
    pie[0] + x,
    pie[1] + sube * SENO + sale * COSENO,
    pie[2] - sube * COSENO + sale * SENO,
  ];
  const giro: V3 = [GRADOS, 0, 0];
  const alto = LINEA[torre].length * RENGLON + 0.7;
  const trozos = LINEA[torre].flatMap((renglon, fila): readonly Solido[] => {
    const sube = alto - 0.35 - (fila + 0.5) * RENGLON;
    let x = -ANCHO / 2 + 0.36;
    return renglon.flatMap((trozo): readonly Solido[] => {
      const suyo = typeof trozo === 'number' ? PELDANOS[torre][trozo] : undefined;
      const texto = suyo?.codigo ?? String(trozo);
      const ancho = anchoDeLetra(texto, 1) + AIRE;
      const centro = x + ancho / 2;
      x += ancho + 0.1;
      if (!estaPuesto(torre, trozo, estado)) return [];
      return [
        caja(
          `trozo-${torre}-${String(fila)}-${texto}`,
          pieza,
          lugar(centro, sube, 0.2),
          [ancho, 0.2, RENGLON - 0.2],
          suyo === undefined ? 'papel' : MATERIAL[suyo.clase],
          {
            ...mas,
            giro,
            luz: suya && trozo === peldano ? 1 : 0,
            impresos: [
              letra(
                texto,
                1,
                [0, texto === '*' ? 0.12 : 0],
                suyo?.clase === 'nombre' ? { tinta: 'claro' } : {},
              ),
            ],
          },
        ),
      ];
    });
  });
  return [
    caja(`cartel-${torre}`, pieza, lugar(0, alto / 2, 0), [ANCHO, 0.2, alto], 'carton', { ...mas, giro }),
    ...trozos,
  ];
}

function escalera(torre: Torre, estado: Estado): readonly Solido[] {
  const { torre: mirada, va, peldano } = estado;
  const suya = mirada === torre && va !== 'entera';
  const x = X[torre];
  const suyos = PELDANOS[torre].map(({ pieza, clase, codigo }, i): Solido => {
    // Lo que aún no se ha leído, o lo que ya se ha quitado, deja su huella en el cartón.
    const puesto = !suya || i <= peldano;
    const que = clase === 'base' ? LO_ULTIMO[torre] : SE_LEE[clase];
    const tinta = clase === 'nombre' ? ({ tinta: 'claro' } as const) : {};
    return caja(
      `peldano-${torre}-${String(i)}`,
      `${torre}/${pieza}`,
      [x, SUELO, PIE - i * HUELLA],
      [ANCHO, puesto ? altoDel(i) : 0.12, HUELLA - 0.06],
      MATERIAL[clase],
      {
        ...enSuPeldano(i),
        luz: suya && i === peldano ? 1 : 0,
        impresos: puesto
          ? [
              letra(codigo, cuerpoDel(i) + 0.05, [0, codigo === '*' ? -0.5 : -0.75], tinta),
              letra(que, cuerpoDel(i), [0, 0.75], { letra: 'interfaz', ...tinta }),
            ]
          : [],
      },
    );
  });
  const [atras, delante] = [PIE - (ultimoDe(torre) + 0.5) * HUELLA - 0.6, PIE + HUELLA / 2 + 0.6];
  return [
    caja(
      `suelo-${torre}`,
      torre,
      [x, 0, (atras + delante) / 2],
      [ANCHO + 1.2, SUELO, delante - atras],
      'carton',
    ),
    ...suyos,
    ...cartel(torre, estado),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => {
  // Los dos asteriscos hacen lo mismo, devolver dónde está una función, y están a la misma altura.
  const enElPuntero = (torre: Torre, lado: number): V3 => [
    X[torre] + lado * (ANCHO / 2 - 1.2),
    SUELO + altoDel(DE_DENTRO),
    PIE - DE_DENTRO * HUELLA,
  ];
  return [
    ...escalera('crear', estado),
    ...escalera('signal', estado),
    ...flecha(
      'hacen-lo-mismo',
      'signal/puntero',
      enElPuntero('signal', -1),
      enElPuntero('crear', 1),
      {
        tendida: estado.va === 'entera' || (estado.torre === 'signal' && estado.peldano === DE_DENTRO),
        arco: 1.4,
      },
      enSuPeldano(DE_DENTRO),
    ),
  ];
};

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 55 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
