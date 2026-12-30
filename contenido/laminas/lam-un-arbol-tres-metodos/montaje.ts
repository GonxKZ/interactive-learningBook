/**
 * El texto delante, letra a letra, y el árbol al fondo. A los lados, dos de los métodos con su forma: una escalera con
 * un escalón por función, que se va llenando de llamadas, y unas barras que miden lo que atrae cada operador y que
 * tienen que pasar de una raya. Debajo de las letras, las tiras que apunta la PEG, tan largas como el trozo que encaja.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  enCuesta,
  flecha,
  flechaConCodos,
  letra,
  sitiosDelArbol,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ARBOLES, CAMBIADAS, delCaso, FUNCIONES, NODOS, REPOSO } from './casos.ts';
import type { Arbol, Estado, Fila, Nodo } from './casos.ts';

export { REPOSO };
export const estadoDelPaso = delCaso satisfies EstadoDelPaso<Estado>;

/** Cartón claro para lo que ha hecho el analizador, y papel para las fichas que lee. */
const CLARO = 0.35;
const SUELO = 0.4;
/** El centro de la mesa del árbol y del texto, entre la escalera y las barras. */
const CENTRO = 0.7;

const LETRA = 1.5;
const TEXTO_Z = 4.6;
/** Con el sitio de detrás de la última, que también cuenta. */
const sitioDeLetra = (texto: string, i: number): number => CENTRO + (i - texto.length / 2) * LETRA;

function texto({ linea, lee }: Estado): readonly Solido[] {
  const suyas = Array.from(linea.texto, (una, i) =>
    caja(
      `letra-${String(i)}`,
      'texto',
      [sitioDeLetra(linea.texto, i), SUELO, TEXTO_Z],
      [LETRA - 0.1, una === ' ' ? 0.3 : 0.8, 2.2],
      'papel',
      {
        luz: lee !== undefined && i >= lee[0] && i < lee[1] ? 1 : 0,
        tono: una === ' ' ? -0.25 : 0,
        aparte: [0, 0.6, 0],
        turno: 0,
        impresos: una === ' ' ? [] : [letra(una, 1.8)],
      },
    ),
  );
  // Debajo, el número de las letras en las que empieza o acaba un apunte. El de detrás de la última también cuenta.
  const sitios = new Set(linea.apuntes.flatMap(({ desde, hasta }) => [desde, hasta ?? desde]));
  const numeros = [...sitios].map((i) =>
    caja(
      `numero-${String(i)}`,
      'texto',
      [sitioDeLetra(linea.texto, i), SUELO, TEXTO_Z + 1.95],
      [i < 10 ? LETRA - 0.1 : 2.4, 0.05, 1.5],
      'papel',
      { aparte: [0, 0.6, 0], turno: 0, impresos: [letra(String(i), 1.45, [0, 0], { letra: 'interfaz' })] },
    ),
  );
  return [
    bandeja('mesa-del-texto', 'texto', [...suyas, ...numeros], { margen: 0.4, grosor: SUELO }),
    ...suyas,
    ...numeros,
  ];
}

const REGLAS = ['producto', 'suma'] as const;
const enLaRegla = (regla: (typeof REGLAS)[number]): number => TEXTO_Z + 4.5 + REGLAS.indexOf(regla) * 2.5;
/** Lo que asoma la mesa por la izquierda, para llevar el nombre de cada regla. */
const ASOMA = 6.6;
const LETRAS = 16;

/** Un apunte es tan largo como el trozo de texto del que habla. */
function peg({ linea, tiras, encendidas, corre }: Estado): readonly Solido[] {
  // Al levantarse se adelanta, para no tapar los números del texto.
  const mas: Mas = { aparte: [0, 1.4, 1.3], turno: 0.2 };
  const suyas = linea.apuntes.slice(0, tiras).map(({ regla, desde, hasta }, i) => {
    const largo = (hasta ?? desde + 1) - desde;
    const cabe = hasta !== null && largo > 1;
    return caja(
      `tira-${String(i)}`,
      regla === 'producto' && desde > 0 ? 'apunte-producto' : 'peg',
      [sitioDeLetra(linea.texto, desde + (largo - 1) / 2), SUELO, enLaRegla(regla)],
      [largo * LETRA - 0.1, hasta === null ? 0.15 : 0.7, 2],
      'carton',
      {
        ...mas,
        luz: encendidas.includes(i) ? 1 : 0,
        tono: hasta === null ? -0.35 : CLARO,
        impresos: [
          letra(
            hasta === null ? 'no' : cabe ? `${String(desde)} a ${String(hasta)}` : String(hasta),
            1.25,
            [0, 0],
            { letra: 'interfaz' },
          ),
        ],
      },
    );
  });
  const ultima = linea.texto.length - 1;
  const [de, a] = [sitioDeLetra(linea.texto, 0), sitioDeLetra(linea.texto, ultima)];
  return [
    ...REGLAS.map((regla) =>
      caja(
        `mesa-de-${regla}`,
        'peg',
        [CENTRO - ASOMA / 2, 0, enLaRegla(regla)],
        [LETRAS * LETRA + 0.7 + ASOMA, SUELO, 2.4],
        'carton',
        {
          impresos: [
            letra(regla, 1.35, [-(LETRAS * LETRA) / 2 - 0.2, 0], {
              letra: 'codigo',
            }),
          ],
        },
      ),
    ),
    ...suyas,
    ...(corre === 'atras'
      ? flecha('vuelta', 'peg', [a + 0.4, SUELO + 0.9, TEXTO_Z], [de, SUELO + 0.9, TEXTO_Z], {
          arco: 2.6,
          radio: 0.14,
        })
      : []),
    ...(corre === 'salta'
      ? flecha(
          'salto',
          'peg',
          [de, SUELO + 0.8, enLaRegla('suma')],
          [a + 0.6, SUELO + 0.8, enLaRegla('suma')],
          { arco: 2.2, radio: 0.14 },
        )
      : []),
  ];
}

const PELDANO = { alto: 0.4, asoma: 2, nombre: 11.4, cubo: 0.75 } as const;
/** Donde caben las llamadas de cada función, una al lado de otra. La que más tiene, cuatro. */
const ANCHO_DEL_PELDANO = PELDANO.nombre + 4 * PELDANO.cubo + 0.3;
const ESCALERA = { derecha: -12.7, atras: -12.8 } as const;
const peldano = (i: number): V3 => [
  ESCALERA.derecha - ANCHO_DEL_PELDANO / 2,
  SUELO,
  ESCALERA.atras + (i + 0.5) * PELDANO.asoma,
];
const altoDelPeldano = (i: number): number => (FUNCIONES.length - i) * PELDANO.alto;
/** Los nombres del fondo, más grandes, para que de lejos se lean igual que los de delante. */
const letraDelPeldano = (i: number): number => 1.5 + (FUNCIONES.length - 1 - i) * 0.05;

function escalera({ linea, llamadas, abiertas, decide, cambiadas }: Estado): readonly Solido[] {
  const orden = cambiadas === true ? CAMBIADAS : FUNCIONES;
  const hechas = Array.from(linea.llamadas.slice(0, llamadas), Number);
  const suyos = orden.flatMap((una, i): readonly Solido[] => {
    const [x, y, z] = peldano(i);
    const pieza = una === 'suma' ? 'llamada-suma' : una === 'producto' ? 'llamada-producto' : 'niveles';
    const mas: Mas = { aparte: [0, (FUNCIONES.length - i) * 0.25, 0], turno: 0.5 };
    const cubos = hechas
      .flatMap((escalon, cual) => (escalon === i ? [cual] : []))
      .map((cual, vez) => {
        const abierta = abiertas.includes(cual);
        return caja(
          `llamada-${una}-${String(vez)}`,
          pieza,
          [x - ANCHO_DEL_PELDANO / 2 + PELDANO.nombre + (vez + 0.5) * PELDANO.cubo, y + altoDelPeldano(i), z],
          [PELDANO.cubo - 0.2, abierta ? 0.9 : 0.25, PELDANO.asoma - 0.8],
          'papel',
          { ...mas, luz: abierta ? 0.7 : 0, tono: abierta ? 0 : -0.15 },
        );
      });
    return [
      caja(
        `funcion-${una}`,
        pieza,
        [x, y, z],
        [ANCHO_DEL_PELDANO, altoDelPeldano(i), PELDANO.asoma],
        i % 2 === 0 ? 'papel' : 'carton',
        {
          ...mas,
          luz: decide === una ? 1 : 0,
          impresos: [letra(una, letraDelPeldano(i), [(PELDANO.nombre - ANCHO_DEL_PELDANO) / 2, 0])],
        },
      ),
      ...cubos,
    ];
  });
  const [x, , z] = peldano((FUNCIONES.length - 1) / 2);
  return [
    caja(
      'mesa-de-la-escalera',
      'niveles',
      [x, 0, z],
      [ANCHO_DEL_PELDANO + 0.8, SUELO, FUNCIONES.length * PELDANO.asoma + 0.8],
      'carton',
    ),
    ...suyos,
  ];
}

const FUERZAS = { izquierda: 14.7, atras: -10.9, entre: 3.2, filas: 6 } as const;
/** Una barra de 70 mide setenta veces esto. Todas empiezan en la misma raya. */
const LARGO = 0.19;
/** El uno de más de `expresion(61)` y `expresion(71)`, tres veces más ancho de lo que le toca. */
const UNO_DE_MAS = 0.6;
const largoDe = (fuerza: number): number => {
  const suelto = fuerza % 10;
  return (fuerza - suelto) * LARGO + (suelto === 0 ? 0 : UNO_DE_MAS);
};
const enLaFila = (i: number): number => FUERZAS.atras + i * FUERZAS.entre;

function barra(fila: Fila, i: number, viva: boolean, primera61: boolean): readonly Solido[] {
  const z = enLaFila(i);
  const mas: Mas = { luz: viva ? 1 : 0, aparte: [0, 1.4, 0], turno: 0.7 };
  if ('signo' in fila) {
    const entra = fila.atrae >= fila.contra;
    const largo = largoDe(fila.atrae);
    return [
      caja(
        `barra-${String(i)}`,
        fila.signo === '*' ? 'compara-por' : 'pratt',
        [FUERZAS.izquierda + largo / 2, SUELO, z],
        [largo, 1, 2.2],
        'carton',
        {
          ...mas,
          tono: entra ? CLARO : -0.2,
          impresos: [letra(`${fila.signo}  ${String(fila.atrae)}`, 1.85)],
        },
      ),
    ];
  }
  const pieza = primera61 ? 'minimo-61' : 'pratt';
  const nombre = `expresion(${String(fila.pide)})`;
  if (fila.pide === 0)
    return [
      caja(`barra-${String(i)}`, pieza, [FUERZAS.izquierda + 5.8, SUELO, z], [11.6, 0.12, 2.2], 'papel', {
        ...mas,
        impresos: [letra(nombre, 1.6)],
      }),
    ];
  const [largo, justo] = [largoDe(fila.pide), largoDe(fila.pide - (fila.pide % 10))];
  return [
    caja(`barra-${String(i)}`, pieza, [FUERZAS.izquierda + justo / 2, SUELO, z], [justo, 0.6, 2.2], 'papel', {
      ...mas,
      impresos: [letra(nombre, Math.min(1.5, justo / nombre.length / 0.6))],
    }),
    ...(largo > justo
      ? [
          caja(
            `uno-de-mas-${String(i)}`,
            pieza,
            [FUERZAS.izquierda + (justo + largo) / 2, SUELO, z],
            [largo - justo, 1.2, 2.2],
            'cobre',
            mas,
          ),
        ]
      : []),
  ];
}

function fuerzas({ linea, filas, vivas }: Estado): readonly Solido[] {
  const suyas = linea.fuerzas.slice(0, filas);
  const primera = suyas.findIndex((fila) => 'pide' in fila && fila.pide > 0);
  const barras = suyas.flatMap((fila, i) => barra(fila, i, vivas.includes(i), i === primera));
  // De cada llamada sale una raya hacia delante, hasta el último operador que se compara con ella.
  const rayas = suyas.flatMap((fila, i): readonly Solido[] => {
    if (!('pide' in fila)) return [];
    const siguientes = suyas.slice(i + 1);
    const otra = siguientes.findIndex((suya) => 'pide' in suya);
    const suyos = (otra === -1 ? siguientes : siguientes.slice(0, otra)).filter(
      (suya) => 'signo' in suya && suya.contra === fila.pide,
    ).length;
    if (suyos === 0) return [];
    const largo = suyos * FUERZAS.entre;
    const x = FUERZAS.izquierda + largoDe(fila.pide) + (fila.pide === 0 ? -0.15 : 0.15);
    const pieza = i === primera ? 'minimo-61' : 'pratt';
    const mas: Mas = { luz: vivas.includes(i) ? 1 : 0.4, aparte: [0, 1.4, 0], turno: 0.7 };
    return [
      caja(
        `raya-${String(i)}`,
        pieza,
        [x, SUELO, enLaFila(i) + FUERZAS.entre / 2 + largo / 2],
        [0.3, 0.1, largo],
        'cobre',
        mas,
      ),
      // A los dos lados de cada operador, un poste: el que llega pasa por en medio.
      ...Array.from({ length: suyos + 1 }, (_, poste) =>
        caja(
          `poste-${String(i)}-${String(poste)}`,
          pieza,
          [x, SUELO, enLaFila(i + poste) + FUERZAS.entre / 2],
          [0.3, 1.9, 0.5],
          'cobre',
          mas,
        ),
      ),
    ];
  });
  const medio = enLaFila((FUERZAS.filas - 1) / 2);
  return [
    caja(
      'mesa-de-las-fuerzas',
      'pratt',
      [FUERZAS.izquierda + 7.55, 0, medio],
      [16.3, SUELO, (FUERZAS.filas - 1) * FUERZAS.entre + 3.4],
      'carton',
    ),
    ...rayas,
    ...barras,
  ];
}

const ARBOL = { z: -5, ancho: 24.4, fondo: 14.6 } as const;
const hondoDe = ({ hijos }: Arbol): number => 1 + Math.max(0, ...hijos.map(hondoDe));
const sitiosDe = (arbol: Arbol): ReadonlyMap<string, V3> =>
  sitiosDelArbol(arbol, {
    entreHojas: 8.1,
    entreNiveles: hondoDe(arbol) > 3 ? 3.9 : 4.6,
    centro: [CENTRO, SUELO, ARBOL.z],
  });
const SITIOS: ReadonlyMap<Arbol, ReadonlyMap<string, V3>> = new Map(
  Object.values(ARBOLES).map((uno) => [uno, sitiosDe(uno)]),
);

const esNodo = (id: string): id is Nodo => Object.hasOwn(NODOS, id);
const parejas = ({ id, hijos }: Arbol): readonly (readonly [padre: Nodo, hijo: Nodo])[] =>
  hijos.flatMap((hijo): readonly (readonly [Nodo, Nodo])[] => [[id, hijo.id], ...parejas(hijo)]);

function arbol(estado: Estado): readonly Solido[] {
  const { arbol: suyo, hechos, nuevo, valores = {}, sale, dice } = estado;
  const mas: Mas = { aparte: [0, 2, 0], turno: 1 };
  const sitios = suyo === undefined ? new Map<string, V3>() : (SITIOS.get(suyo) ?? sitiosDe(suyo));
  const nodos = [...sitios].flatMap(([id, en]): readonly Solido[] => {
    if (!esNodo(id)) return [];
    const [rotulo, pieza] = NODOS[id];
    const hecho = hechos.includes(id);
    return [
      caja(`nodo-${id}`, pieza, en, [4.4, hecho ? 0.9 : 0.1, 2.2], pieza === 'arbol' ? 'papel' : 'carton', {
        ...mas,
        luz: nuevo === id ? 1 : 0,
        tono: (pieza === 'arbol' ? 0 : CLARO) - (hecho ? 0 : 0.25),
        impresos: [letra(valores[id] ?? rotulo, 1.9)],
      }),
    ];
  });
  const ramas = (suyo === undefined ? [] : parejas(suyo)).flatMap(([padre, hijo]): readonly Solido[] => {
    const [de, a] = [sitios.get(hijo), sitios.get(padre)];
    if (de === undefined || a === undefined || !hechos.includes(padre)) return [];
    return flecha(
      `rama-${hijo}`,
      NODOS[padre][1],
      [de[0], de[1] + 0.9, de[2] - 0.9],
      [a[0] + Math.sign(de[0] - a[0]) * 1.7, a[1] + 0.45, a[2] + 1.15],
      { arco: 0.2 },
      { ...mas, luz: nuevo === padre ? 1 : 0 },
    );
  });
  const nodo = nuevo === undefined ? undefined : sitios.get(nuevo);
  return [
    caja('mesa-del-arbol', 'arbol', [CENTRO, 0, ARBOL.z], [ARBOL.ancho, SUELO, ARBOL.fondo], 'carton'),
    ...nodos,
    ...ramas,
    ...(sale === undefined || nodo === undefined ? [] : deDonde(estado, sale, nodo, sitios)),
    ...(dice === undefined ? [] : aviso(dice)),
  ];
}

/**
 * Del sitio en el que se ha decidido al nodo que sale de allí, sin pasar por encima de ningún otro. Desde un lado va por
 * detrás del árbol, a la altura del nodo. Si ahí ya hay otro, por el hueco que tiene delante.
 */
function deDonde(
  estado: Estado,
  sale: NonNullable<Estado['sale']>,
  nodo: V3,
  sitios: ReadonlyMap<string, V3>,
): readonly Solido[] {
  const [x, y, z] = nodo;
  if (sale === 'tira') {
    const { regla = 'suma' } = estado.linea.apuntes[estado.encendidas[0] ?? 0] ?? {};
    // Sube derecha. La de la raíz, por el hueco que hay a su izquierda, para no pisar la `G`.
    const alLado = estado.nuevo === 'resta';
    const porDonde = alLado ? x - 2.2 : x;
    return flecha(
      'de-donde-sale',
      null,
      [porDonde, SUELO + 0.7, enLaRegla(regla) - 0.6],
      [porDonde, y + 0.5, z + (alLado ? 0 : 1.2)],
      { arco: 1.6, radio: 0.1 },
    );
  }
  const orden = estado.cambiadas === true ? CAMBIADAS : FUNCIONES;
  const escalon = estado.decide === undefined ? 0 : orden.indexOf(estado.decide);
  const [lado, pasillo, origen]: readonly [number, number, V3] =
    sale === 'escalon'
      ? [
          -1,
          CENTRO - ARBOL.ancho / 2 - 0.1,
          [ESCALERA.derecha - 0.3, SUELO + altoDelPeldano(escalon), peldano(escalon)[2]],
        ]
      : [
          1,
          CENTRO + ARBOL.ancho / 2 + 0.3,
          [FUERZAS.izquierda + 0.4, SUELO + 1, enLaFila(estado.vivas[0] ?? 0)],
        ];
  const hayOtro = [...sitios.values()].some(([otra, , fondo]) => fondo === z && (otra - x) * lado > 0);
  const ruta = hayOtro ? z + 2.3 : z;
  const alto = y + 0.9;
  return flechaConCodos(
    'de-donde-sale',
    null,
    [
      origen,
      [pasillo, alto, origen[2]],
      [pasillo, alto, ruta],
      ...(hayOtro
        ? [[x + lado * 1.2, alto, ruta] satisfies V3, [x + lado * 1.2, y + 0.5, z + 1.2] satisfies V3]
        : [[x + lado * 2.3, y + 0.5, z] satisfies V3]),
    ],
    { radio: 0.1 },
  );
}

/** Lo que contesta el analizador, donde tendría que estar el árbol. */
function aviso(dice: string): readonly Solido[] {
  const [, primero = dice, segundo = ''] = /^(.*?) (y .*)$/u.exec(dice) ?? [];
  const letrero = caja('aviso', 'arbol', [CENTRO, SUELO, ARBOL.z + 3.2], [20, 0.3, 6.4], 'papel', {
    luz: 0.6,
    impresos: [primero, segundo].map((uno, i) => letra(uno, 2.3, [0, i * 2.8 - 1.4], { letra: 'interfaz' })),
  });
  return [
    enCuesta(letrero),
    caja('pie-del-aviso', 'arbol', [CENTRO, SUELO, ARBOL.z - 1.4], [12, 2.9, 0.4], 'aluminio'),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...texto(estado),
  ...peg(estado),
  ...escalera(estado),
  ...fuerzas(estado),
  ...arbol(estado),
];
const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 52 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
