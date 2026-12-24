/**
 * Un hilo a cada lado y la memoria en medio. Lo que escribe un hilo entra en su canal, que es el búfer, y sale por el otro
 * extremo en el mismo orden. Una lectura mira primero en el canal y, si allí no hay nada, va hasta la memoria.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Numero = 0 | 1;
/** Dónde está una escritura: sin hacer, en su sitio del canal (0 es la salida) o ya en la memoria. */
type Donde = 'sin-hacer' | 0 | 1 | 'fuera';

export interface Estado {
  /** Cuántas instrucciones ha hecho cada hilo. */
  readonly hechas: readonly [number, number];
  readonly x1: Donde;
  readonly y2: Donde;
  readonly x2: Donde;
  readonly memoria: Readonly<Record<'x' | 'y', 0 | 1 | 2>>;
  readonly r1: '1' | '';
  readonly r2: '0' | '';
  /** Si el hilo 1 tiene cogido el cerrojo de `lock`. */
  readonly cogido?: boolean;
  /** De dónde se está leyendo ahora mismo. */
  readonly lee?: 'bufer' | 'memoria';
  /** Las casillas de la memoria en las que acaba de caer una escritura. */
  readonly cae?: readonly ('x' | 'y')[];
  readonly enciende?: 'x1' | 'bufer-0' | 'memoria' | 'del-1' | 'bufer-1' | 'cerrojo';
}

const AL_EMPEZAR: Estado = {
  hechas: [0, 0],
  x1: 'sin-hacer',
  y2: 'sin-hacer',
  x2: 'sin-hacer',
  memoria: { x: 0, y: 0 },
  r1: '',
  r2: '',
};
/** Los dos con algo en el canal, que es cuando se ve para qué sirve cada cosa. */
export const REPOSO: Estado = { ...AL_EMPEZAR, hechas: [3, 2], x1: 0, y2: 0, x2: 1, r1: '1', r2: '0' };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  n6: [
    { ...AL_EMPEZAR, hechas: [1, 0], x1: 0, enciende: 'x1' },
    { ...AL_EMPEZAR, hechas: [2, 0], x1: 0, r1: '1', lee: 'bufer', enciende: 'bufer-0' },
    { ...AL_EMPEZAR, hechas: [3, 0], x1: 0, r1: '1', r2: '0', lee: 'memoria', enciende: 'memoria' },
    {
      ...AL_EMPEZAR,
      hechas: [3, 2],
      x1: 0,
      y2: 'fuera',
      x2: 'fuera',
      memoria: { x: 2, y: 2 },
      r1: '1',
      r2: '0',
      cae: ['x', 'y'],
      enciende: 'del-1',
    },
    {
      ...AL_EMPEZAR,
      hechas: [3, 2],
      x1: 'fuera',
      y2: 'fuera',
      x2: 'fuera',
      memoria: { x: 1, y: 2 },
      r1: '1',
      r2: '0',
      cae: ['x'],
      enciende: 'x1',
    },
  ],
  'soltar-un-cerrojo': [
    { ...AL_EMPEZAR, cogido: true, enciende: 'cerrojo' },
    { ...AL_EMPEZAR, hechas: [0, 2], y2: 0, x2: 1, enciende: 'del-1' },
    {
      ...AL_EMPEZAR,
      hechas: [0, 2],
      y2: 'fuera',
      x2: 0,
      memoria: { x: 0, y: 2 },
      cae: ['y'],
      enciende: 'bufer-1',
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PROGRAMAS = [
  ['x = 1', 'r1 = x', 'r2 = y'],
  ['y = 2', 'x = 2'],
] as const;
/** El hilo 0 está a la izquierda, y el 1, a la derecha: lo suyo es lo mismo, visto en un espejo. */
const lado = (numero: Numero): -1 | 1 => (numero === 0 ? -1 : 1);
const X = { hilo: 15.8, entrada: 11.8, salida: 3.6, registros: [8.4, 5.2] } as const;
const Z = { linea: -3.4, canal: -1.7, registros: 2.7, detras: -6.6 } as const;
/** Lo que ocupa una línea de un programa, y de una a la siguiente. */
const RENGLON = 2.3;
const FICHA = [3.8, 0.7, 1.9] as const;

function hilo(numero: Numero, { hechas, r1, r2, lee }: Estado): readonly Solido[] {
  const este = `hilo-${String(numero)}`;
  const x = lado(numero) * X.hilo;
  const mas = { aparte: [lado(numero) * 2.4, 0, 0], turno: 0.2 } as const;
  const lineas = PROGRAMAS[numero].map((texto, i) =>
    tarjeta(
      `${este}-linea-${String(i)}`,
      este,
      [x, SUELO, Z.linea + i * RENGLON],
      { renglones: [texto], cuerpo: 1.35, ancho: 6.2, fondo: RENGLON - 0.2, grosor: 0.3 },
      { ...mas, tono: i < hechas[numero] ? -0.3 : 0 },
    ),
  );
  const registros = (numero === 0 ? [r1, r2] : ['', '']).map((vale, i) =>
    tarjeta(
      `${este}-registro-${String(i)}`,
      `${este}/registros`,
      [lado(numero) * (X.registros[i] ?? 0), 0, Z.registros],
      {
        renglones: [numero === 0 ? `r${String(i + 1)}` : '', vale],
        cuerpo: 1.2,
        ancho: 3,
        fondo: 3.2,
        grosor: 0.7,
        material: 'estaño',
      },
      {
        luz: numero === 0 && lee === (i === 0 ? 'bufer' : 'memoria') ? 1 : 0,
        aparte: [0, 0, 2],
        turno: 0.4,
      },
    ),
  );
  return [
    bandeja(`suelo-${este}`, este, lineas, { margen: 0.5, grosor: SUELO }, mas),
    ...lineas,
    tarjeta(
      `nombre-${este}`,
      este,
      [x, 0, Z.linea + (PROGRAMAS[numero].length + 0.1) * RENGLON],
      {
        renglones: [`hilo ${String(numero)}`],
        cuerpo: 1.4,
        ancho: 7.2,
        letra: 'interfaz',
        grosor: 0.25,
      },
      mas,
    ),
    ...registros,
  ];
}

/** Un canal con dos paredes. Lo que entra por el lado del hilo solo puede salir por el de la memoria. */
function canal(numero: Numero, { enciende }: Estado): readonly Solido[] {
  const pieza = `hilo-${String(numero)}/bufer`;
  const centro = (lado(numero) * (X.entrada + X.salida)) / 2;
  const largo = X.entrada - X.salida;
  const mas = {
    luz: enciende === `bufer-${String(numero)}` ? 1 : 0,
    aparte: [0, 1.4, 0],
    turno: 0.6,
  } as const;
  return [
    caja(`canal-${String(numero)}`, pieza, [centro, SUELO, Z.canal], [largo, 0.3, 2.6], 'aluminio', mas),
    ...[-1, 1].map((cual) =>
      caja(
        `pie-${String(numero)}-${cual < 0 ? 'a' : 'b'}`,
        pieza,
        [centro + cual * (largo / 2 - 0.6), 0, Z.canal],
        [0.6, SUELO, 2.4],
        'carton',
        mas,
      ),
    ),
    caja(`detras-${String(numero)}`, pieza, [centro, 0, Z.canal - 1.45], [largo, 1.6, 0.3], 'aluminio', mas),
    // La de delante está de pie, con el nombre hacia quien mira.
    caja(`delante-${String(numero)}`, pieza, [centro, 0.85, Z.canal + 1.3], [largo, 0.3, 1.7], 'papel', {
      ...mas,
      giro: [90, 0, 0],
      impresos: [
        // Al lado contrario de la salida, que es de donde baja lo que se lee.
        letra('búfer', 1.25, [lado(numero) * (largo / 2 - 2.3), 0], { letra: 'interfaz' }),
      ],
    }),
  ];
}

/** Una escritura: sale de su línea, espera en el canal y acaba dentro de la casilla de la memoria. */
function escritura(
  id: string,
  numero: Numero,
  {
    texto,
    linea,
    donde,
    casilla,
    luz,
  }: { texto: string; linea: number; donde: Donde; casilla: V3; luz: number },
): Solido {
  const enElCanal = (sitio: number): V3 => [
    lado(numero) * (X.salida + 2.1 + sitio * 4),
    SUELO + 0.3,
    Z.canal - 0.1,
  ];
  const guardada = donde === 'sin-hacer' || donde === 'fuera';
  return caja(
    `escribe-${id}`,
    `hilo-${String(numero)}/bufer/pendiente`,
    donde === 'sin-hacer'
      ? [lado(numero) * X.hilo, SUELO + 0.05, Z.linea + linea * RENGLON]
      : donde === 'fuera'
        ? casilla
        : enElCanal(donde),
    guardada ? [2.6, 0.2, 1.5] : FICHA,
    'dato',
    {
      luz: guardada ? 0 : luz,
      impresos: guardada ? [] : [letra(texto, 1.15)],
      aparte: guardada ? [0, 0, 0] : [0, 3, 0],
      turno: 0,
    },
  );
}

/** Los canales salen entre las dos casillas. */
const CASILLAS = {
  x: [0, SUELO, Z.canal - 1.65],
  y: [0, SUELO, Z.canal + 1.65],
} as const satisfies Record<string, V3>;

function memoria({ memoria: vale, cae = [], enciende }: Estado): readonly Solido[] {
  const casillas = (['x', 'y'] as const).map((cual) =>
    caja(`casilla-${cual}`, 'memoria', CASILLAS[cual], [5, 0.6, 3.1], 'cobre', {
      luz: enciende === 'memoria' || cae.includes(cual) ? 1 : 0,
      impresos: [letra(cual, 1.6, [-1.2, 0]), letra(String(vale[cual]), 1.8, [1.2, 0])],
    }),
  );
  return [
    bandeja('suelo-de-la-memoria', 'memoria', casillas, { margen: 0.4, grosor: SUELO }),
    ...casillas,
    tarjeta('nombre-de-la-memoria', 'memoria', [0, 0, Z.canal + 5], {
      renglones: ['memoria'],
      cuerpo: 1.3,
      ancho: 6.4,
      letra: 'interfaz',
      grosor: 0.25,
    }),
  ];
}

/** Un candado sobre la memoria entera. Cogido, se cierra. */
function cerrojo({ cogido = false, enciende }: Estado): readonly Solido[] {
  const z = Z.detras;
  const mas = {
    luz: enciende === 'cerrojo' ? 1 : 0,
    aparte: [0, 0.6, -1.6],
    turno: 0.8,
  } as const;
  const abre = cogido ? 0 : 0.9;
  return [
    caja('candado', 'cerrojo', [0, 1.35, z], [4.4, 1.4, 2.7], 'oro', {
      ...mas,
      giro: [74, 0, 0],
      impresos: [letra('lock', 1.4)],
    }),
    {
      id: 'arco-del-candado',
      pieza: 'cerrojo',
      forma: 'hilo',
      en: [-1.3, 2.5 + abre, z + 0.2],
      hasta: [1.3, 2.5 + abre * (cogido ? 1 : 1.6), z + 0.2],
      radio: 0.28,
      arco: 1.7,
      material: 'tungsteno',
      ...mas,
    },
  ];
}

/** La barrera de `mfence`: baja delante del hilo hasta que su canal se vacía. */
function valla(): readonly Solido[] {
  const [x, z] = [-(X.entrada + X.salida) / 2, Z.detras + 0.4];
  const mas = { aparte: [0, 1.2, -1.2], turno: 0.8 } as const;
  return [
    caja('poste-de-la-valla', 'valla', [x - 3.1, 0, z], [0.7, 2.4, 0.7], 'laca', mas),
    caja('brazo-de-la-valla', 'valla', [x + 0.3, 1.6, z + 0.2], [6.6, 0.3, 1.9], 'papel', {
      ...mas,
      giro: [70, 0, 0],
      impresos: [letra('mfence', 1.35)],
    }),
    caja('apoyo-de-la-valla', 'valla', [x + 3.1, 0, z], [0.5, 1.4, 0.5], 'laca', mas),
  ];
}

/** Por dónde llega lo que se lee: del canal propio o, si allí no está, de la memoria. */
function lecturas({ lee }: Estado): readonly Solido[] {
  const [enR1, enR2] = [-X.registros[0], -X.registros[1]];
  const mas = { aparte: [0, 0, 0] } as const;
  return [
    ...flecha(
      'lee-del-bufer',
      'hilo-0/registros',
      [enR1 + 1.7, 1.2, Z.canal + 0.6],
      [enR1 + 1.1, 0.9, Z.registros - 1],
      { tendida: lee === 'bufer', arco: 1.1, radio: 0.14 },
      mas,
    ),
    ...flecha(
      'lee-de-la-memoria',
      'hilo-0/registros',
      [-2.4, SUELO + 0.6, Z.canal + 2.2],
      [enR2 + 1.3, 0.9, Z.registros - 0.1],
      { tendida: lee === 'memoria', arco: 0.8, radio: 0.14 },
      mas,
    ),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const { x1, y2, x2, enciende } = estado;
  const delUno = enciende === 'del-1' ? 1 : 0.35;
  return [
    ...hilo(0, estado),
    ...hilo(1, estado),
    ...canal(0, estado),
    ...canal(1, estado),
    ...memoria(estado),
    ...cerrojo(estado),
    ...valla(),
    escritura('x1', 0, {
      texto: 'x = 1',
      linea: 0,
      donde: x1,
      casilla: CASILLAS.x,
      luz: enciende === 'x1' ? 1 : 0.35,
    }),
    escritura('y2', 1, { texto: 'y = 2', linea: 0, donde: y2, casilla: CASILLAS.y, luz: delUno }),
    escritura('x2', 1, { texto: 'x = 2', linea: 1, donde: x2, casilla: CASILLAS.x, luz: delUno }),
    ...lecturas(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
