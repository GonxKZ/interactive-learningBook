/**
 * Ficha y las ocho escenas mínimas de la mesa `coma-flotante` del laboratorio 1.
 */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  FORMATOS_FLOTANTE,
  codificarDecimal,
  compararFlotantes,
  decimalExacto,
  decodificarFlotante,
  ulpDe,
} from '../comun/flotante.ts';
import type { AccionDeFlotante, ConfiguracionDeFlotante, EstadoDeFlotante } from './motor.ts';

export type EscenarioDeFlotante = Escenario<ConfiguracionDeFlotante, EstadoDeFlotante, AccionDeFlotante>;

const F32 = FORMATOS_FLOTANTE.binary32;
const F64 = FORMATOS_FLOTANTE.binary64;

const codificar = (formato: 'binary32' | 'binary64', texto: string): bigint =>
  codificarDecimal(FORMATOS_FLOTANTE[formato], texto, 'mas-cercano-par') ?? 0n;

export const fichaDeComaFlotante: FichaDeMesa = {
  id: 'lab01/coma-flotante',
  titulo: 'Los tres campos y la regla que se ensancha',
  resumen:
    'Aritmética IEEE 754 paso a paso con enteros grandes exactos en cinco formatos (8 bits, binary16, bfloat16, binary32 y binary64) y cuatro modos de redondeo.',
  representa: [
    'La codificación exacta de signo, exponente con sesgo y fracción con bit oculto, además de ceros con signo, subnormales, infinitos y valores `NaN`.',
    'Suma, resta, multiplicación y división exactas con `BigInt` en los cuatro modos de redondeo, contrastadas con cero diferencias frente a GCC 15.2 en treinta millones de parejas.',
    'La suma compensada de Kahan frente a la suma ingenua y la cancelación al restar números próximos.',
  ],
  omite: [
    'Las trampas y banderas de excepción de hardware (`FE_INEXACT`, `FE_INVALID`) y las instrucciones fusionadas (FMA), que se tratan en `error-numerico`.',
    'Las diferencias de latencia en el silicio entre resultados normales y subnormales.',
  ],
  fuentes: [
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 4-12 y teorema 8 (p. 51)' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 3, 7 y 16' },
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§2 (redondeo y asociatividad)' },
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'p. 26 (bfloat16)' },
  ],
};

export const unDecimo: EscenarioDeFlotante = {
  id: 'un-decimo',
  titulo: 'Un décimo más dos décimos',
  invitacion:
    'Suma 0,1 + 0,2 en binary64 paso a paso y compáralo con binary32. Mira el valor exacto que se guarda antes de sumar.',
  configuracion: {
    formato: 'binary64',
    modoOperacion: 'aritmetica',
    operacion: 'sumar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: codificar('binary64', '0.1'),
    b: codificar('binary64', '0.2'),
    textoOriginalA: '0.1',
    textoOriginalB: '0.2',
  },
  comparar: {
    rotulos: ['Doble precisión (binary64)', 'Precisión simple (binary32)'],
    configuracion: {
      formato: 'binary32',
      modoOperacion: 'aritmetica',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: codificar('binary32', '0.1'),
      b: codificar('binary32', '0.2'),
      textoOriginalA: '0.1',
      textoOriginalB: '0.2',
    },
  },
  horizonte: 10,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta: '¿Por qué en binary64 la suma `0.1 + 0.2` no da el mismo patrón que `0.3`?',
    opciones: [
      'Ni 0,1 ni 0,2 tienen fracción finita en base dos; los dos redondean hacia arriba y su suma se pasa en 1 ULP de 0,3',
      'La suma en coma flotante pierde dígitos al alinear los exponentes de 0,1 y 0,2',
      'En binary32 sí coincide con `0.3f`, y el desvío solo aparece en binary64',
    ],
    segun: 'las-dos-historias',
    correcta: ([doble, simple]) => {
      const tres64 = codificar('binary64', '0.3');
      const tres32 = codificar('binary32', '0.3');
      return compararFlotantes(F64, doble.estado.resultado ?? 0n, tres64) === 'mayor' &&
        simple.estado.resultado === tres32
        ? 0
        : 1;
    },
    explicacion: ([doble, simple]) => {
      const res64 = doble.estado.resultado ?? 0n;
      const res32 = simple.estado.resultado ?? 0n;
      return `En binary64, 0,1 y 0,2 se guardan ligeramente por encima y su suma queda en ${decimalExacto(F64, res64).slice(0, 22)}…, 1 ULP por encima de 0,3. En binary32 la suma vale ${decimalExacto(F32, res32)} (coincide por casualidad con el patrón de 0,3f, aunque tampoco vale 0,3 exacto).`;
    },
  },
};

export const elHueco: EscenarioDeFlotante = {
  id: 'el-hueco',
  titulo: 'El hueco a partir de 2^24',
  invitacion:
    'Suma 16.777.216 + 1 en binary32 con redondeo al más cercano y compáralo con redondeo hacia +∞. Fíjate en la ULP de esa ventana.',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'aritmetica',
    operacion: 'sumar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: codificar('binary32', '16777216'),
    b: codificar('binary32', '1'),
    textoOriginalA: '16777216',
    textoOriginalB: '1',
  },
  comparar: {
    rotulos: ['Al más cercano (empate a par)', 'Hacia +∞'],
    configuracion: {
      formato: 'binary32',
      modoOperacion: 'aritmetica',
      operacion: 'sumar',
      redondeo: 'hacia-mas-infinito',
      subnormales: true,
      a: codificar('binary32', '16777216'),
      b: codificar('binary32', '1'),
      textoOriginalA: '16777216',
      textoOriginalB: '1',
    },
  },
  horizonte: 10,
  fotogramas: [0, 2, 6],
  prediccion: {
    pregunta:
      '¿Cuánto da `16777216 + 1` en binary32 al redondear al más cercano frente a redondear hacia +∞?',
    opciones: [
      '16.777.216 al más cercano (empate a par) y 16.777.218 hacia +∞',
      '16.777.217 en los dos modos, porque 16.777.217 cabe en 32 bits',
      '16.777.216 en los dos modos, porque el 1 se descarta al alinear',
    ],
    segun: 'las-dos-historias',
    correcta: ([par, arriba]) =>
      decimalExacto(F32, par.estado.resultado ?? 0n) === '16777216' &&
      decimalExacto(F32, arriba.estado.resultado ?? 0n) === '16777218'
        ? 0
        : 1,
    explicacion: ([par, arriba]) => {
      const rPar = par.estado.resultado ?? 0n;
      const rArr = arriba.estado.resultado ?? 0n;
      return `En la ventana \`[2^24, 2^25)\` de binary32, la separación entre vecinos es ${ulpDe(F32, rPar)}: 16.777.217 queda justo a mitad de camino. Con empate a par cae en ${decimalExacto(F32, rPar)}, y hacia +∞ salta a ${decimalExacto(F32, rArr)}.`;
    },
  },
};

export const cercaDelCero: EscenarioDeFlotante = {
  id: 'cerca-del-cero',
  titulo: 'Los subnormales rellenan el hueco del cero',
  invitacion:
    'Divide el menor normal de binary32 (2^−126) entre 2 con desbordamiento gradual y sin subnormales (volcado a cero).',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'aritmetica',
    operacion: 'dividir',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: 0x0080_0000n,
    b: 0x4000_0000n,
  },
  comparar: {
    rotulos: ['Con subnormales (IEEE 754)', 'Sin subnormales (volcado a cero)'],
    configuracion: {
      formato: 'binary32',
      modoOperacion: 'aritmetica',
      operacion: 'dividir',
      redondeo: 'mas-cercano-par',
      subnormales: false,
      a: 0x0080_0000n,
      b: 0x4000_0000n,
    },
  },
  horizonte: 10,
  fotogramas: [0, 3, 5],
  prediccion: {
    pregunta: '¿Qué ocurre al dividir el menor normal `2^−126` entre 2 con y sin subnormales?',
    opciones: [
      'Con subnormales queda `2^−127` (exponente 0, fracción distinta de cero); con volcado a cero cae directamente en 0',
      'En los dos casos da 0, porque ningún binary32 baja de `2^−126`',
      'En los dos casos da `2^−127`, pero sin subnormales tarda más pasos',
    ],
    segun: 'las-dos-historias',
    correcta: ([gradual, ftz]) =>
      decodificarFlotante(F32, gradual.estado.resultado ?? 0n).clase === 'subnormal' &&
      decodificarFlotante(F32, ftz.estado.resultado ?? 0n).clase === 'cero'
        ? 0
        : 1,
    explicacion: ([gradual, ftz]) => {
      const decG = decodificarFlotante(F32, gradual.estado.resultado ?? 0n);
      const decF = decodificarFlotante(F32, ftz.estado.resultado ?? 0n);
      return `Con subnormales el resultado entra en clase ${decG.clase} (exponente bruto ${decG.exponenteBruto}, fracción \`0x${decG.fraccion.toString(16).toUpperCase()}\`) y no se vuelve cero de golpe; con volcado a cero cae en clase ${decF.clase}.`;
    },
  },
};

export const sinResultado: EscenarioDeFlotante = {
  id: 'sin-resultado',
  titulo: 'Infinito, cero negativo y `NaN`',
  invitacion:
    'Compara `0 / 0` con `1 / −0` en binary32. Comprueba qué sale en cada caso y por qué `x == x` falla solo en uno.',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'aritmetica',
    operacion: 'dividir',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: 0x0000_0000n,
    b: 0x0000_0000n,
  },
  comparar: {
    rotulos: ['0 / 0 (operación inválida)', '1 / −0 (división entre cero negativo)'],
    configuracion: {
      formato: 'binary32',
      modoOperacion: 'aritmetica',
      operacion: 'dividir',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: 0x3f80_0000n,
      b: 0x8000_0000n,
    },
  },
  horizonte: 6,
  fotogramas: [0, 3],
  prediccion: {
    pregunta: '¿Qué produce `0 / 0` frente a `1 / −0` en IEEE 754?',
    opciones: [
      '`0 / 0` produce `qNaN` (con `x == x` falso) y `1 / −0` produce −∞ (con `x == x` verdadero)',
      'Las dos producen +∞, porque −0 es igual a +0',
      'Las dos producen `NaN` porque dividir entre cero nunca tiene valor',
    ],
    segun: 'las-dos-historias',
    correcta: ([ceroEntreCero, unoEntreMenosCero]) => {
      const r1 = ceroEntreCero.estado.resultado ?? 0n;
      const r2 = unoEntreMenosCero.estado.resultado ?? 0n;
      return decodificarFlotante(F32, r1).clase === 'nan' &&
        compararFlotantes(F32, r1, r1) === 'desordenado' &&
        decodificarFlotante(F32, r2).clase === 'infinito' &&
        decodificarFlotante(F32, r2).signo === 1
        ? 0
        : 1;
    },
    explicacion: ([ceroEntreCero, unoEntreMenosCero]) => {
      const r1 = ceroEntreCero.estado.resultado ?? 0n;
      const r2 = unoEntreMenosCero.estado.resultado ?? 0n;
      return `\`0 / 0\` es indeterminado y devuelve \`${decimalExacto(F32, r1)}\`, que se compara como desordenado consigo mismo; \`1 / −0\` conserva el signo negativo del cero y devuelve \`${decimalExacto(F32, r2)}\`.`;
    },
  },
};

export const restarCasiIguales: EscenarioDeFlotante = {
  id: 'restar-casi-iguales',
  titulo: 'Restar dos números casi iguales',
  invitacion:
    'Resta `1000000,1 − 1000000` en binary32 y en binary64. La resta es exacta, pero saca a la luz el error que ya traía el primer número.',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'aritmetica',
    operacion: 'restar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: codificar('binary32', '1000000.1'),
    b: codificar('binary32', '1000000'),
    textoOriginalA: '1000000.1',
    textoOriginalB: '1000000',
  },
  comparar: {
    rotulos: ['Precisión simple (binary32)', 'Doble precisión (binary64)'],
    configuracion: {
      formato: 'binary64',
      modoOperacion: 'aritmetica',
      operacion: 'restar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: codificar('binary64', '1000000.1'),
      b: codificar('binary64', '1000000'),
      textoOriginalA: '1000000.1',
      textoOriginalB: '1000000',
    },
  },
  horizonte: 10,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta: '¿Qué valor sale al restar `1000000,1 − 1000000` en binary32?',
    opciones: [
      '0,125 (un 25 % de error relativo porque 1.000.000,1 se guardó como 1.000.000,125)',
      '0,1 exacto, porque la diferencia es pequeña y cabe en binary32',
      '0, porque 0,1 es menor que la ULP de 1.000.000 en binary32',
    ],
    segun: 'las-dos-historias',
    correcta: ([simple, doble]) =>
      decimalExacto(F32, simple.estado.resultado ?? 0n) === '0,125' &&
      decimalExacto(F64, doble.estado.resultado ?? 0n).startsWith('0,10000000009')
        ? 0
        : 1,
    explicacion: ([simple, doble]) => {
      const r32 = simple.estado.resultado ?? 0n;
      const r64 = doble.estado.resultado ?? 0n;
      return `En binary32, la separación cerca de 1.000.000 es ${ulpDe(F32, simple.estado.a)}, así que 1.000.000,1 se redondeó a ${decimalExacto(F32, simple.estado.a)} y la resta exacta expone ${decimalExacto(F32, r32)}. En binary64 el error es mucho menor: ${decimalExacto(F64, r64).slice(0, 22)}….`;
    },
  },
};

const GRANDE_32 = codificar('binary32', '16777216');
const UNO_32 = codificar('binary32', '1');
const LISTA_SUMA: readonly bigint[] = [
  GRANDE_32,
  UNO_32,
  UNO_32,
  UNO_32,
  UNO_32,
  UNO_32,
  UNO_32,
  UNO_32,
  UNO_32,
];

export const sumarEnOtroOrden: EscenarioDeFlotante = {
  id: 'sumar-en-otro-orden',
  titulo: 'Sumar en orden ingenuo frente a Kahan',
  invitacion:
    'Suma 16.777.216 seguido de ocho unos en binary32: a la izquierda con suma ingenua y a la derecha guardando lo perdido con Kahan.',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'secuencia',
    operacion: 'sumar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: GRANDE_32,
    b: UNO_32,
    algoritmo: 'ingenua',
    sumandos: LISTA_SUMA,
  },
  comparar: {
    rotulos: ['Suma ingenua', 'Suma compensada de Kahan'],
    configuracion: {
      formato: 'binary32',
      modoOperacion: 'secuencia',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: GRANDE_32,
      b: UNO_32,
      algoritmo: 'kahan',
      sumandos: LISTA_SUMA,
    },
  },
  horizonte: 12,
  fotogramas: [0, 3, 9],
  prediccion: {
    pregunta:
      '¿En qué valor acaba la suma de 16.777.216 y ocho unos en binary32 con suma ingenua frente a Kahan?',
    opciones: [
      'Ingenua queda en 16.777.216 y Kahan llega al valor exacto 16.777.224',
      'Las dos llegan a 16.777.224 porque los ocho unos suman un múltiplo de dos',
      'Las dos se quedan en 16.777.216 porque el primer 1 ya se pierde',
    ],
    segun: 'las-dos-historias',
    correcta: ([ingenua, kahan]) =>
      decimalExacto(F32, ingenua.estado.resultado ?? 0n) === '16777216' &&
      decimalExacto(F32, kahan.estado.resultado ?? 0n) === '16777224'
        ? 0
        : 1,
    explicacion: ([ingenua, kahan]) =>
      `La suma ingenua pierde cada 1 en el redondeo y acaba en ${decimalExacto(F32, ingenua.estado.resultado ?? 0n)}. Kahan guarda cada 1 descartado en la compensación c: al juntar dos unos, c alcanza la ULP de 2 y suma de dos en dos hasta ${decimalExacto(F32, kahan.estado.resultado ?? 0n)}.`,
  },
};

export const todosLosDeOchoBits: EscenarioDeFlotante = {
  id: 'todos-los-de-ocho-bits',
  titulo: 'Todos los números de 8 bits',
  invitacion:
    'Recorre 8 saltos seguidos en el formato de 8 bits (1+4+3) partiendo de 1 y compáralos con 8 saltos partiendo de 2.',
  configuracion: {
    formato: 'ocho-bits',
    modoOperacion: 'recorrer-formato',
    operacion: 'sumar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: 0x38n,
    b: 0x40n,
    pasosDeRecorrido: 8,
  },
  comparar: {
    rotulos: ['Ventana de 1 a 2 (desde 1)', 'Ventana de 2 a 4 (desde 2)'],
    configuracion: {
      formato: 'ocho-bits',
      modoOperacion: 'recorrer-formato',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: 0x40n,
      b: 0x48n,
      pasosDeRecorrido: 8,
    },
  },
  horizonte: 10,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Adónde llegan 8 saltos al siguiente representable en 8 bits desde 1 frente a desde 2?',
    opciones: [
      'Desde 1 llega a 2 (paso 0,125) y desde 2 llega a 4 (paso 0,25): hay los mismos 8 números en cada ventana',
      'Desde 2 llega a 3 porque el paso entre números consecutivos es siempre 0,125',
      'En la ventana de 2 a 4 caben el doble de números porque el intervalo mide el doble',
    ],
    segun: 'las-dos-historias',
    correcta: ([v1, v2]) => {
      const f8 = FORMATOS_FLOTANTE['ocho-bits'];
      return decimalExacto(f8, v1.estado.resultado ?? 0n) === '2' &&
        decimalExacto(f8, v2.estado.resultado ?? 0n) === '4'
        ? 0
        : 1;
    },
    explicacion: ([v1, v2]) => {
      const f8 = FORMATOS_FLOTANTE['ocho-bits'];
      return `Con 3 bits de fracción hay exactamente 8 números en cada ventana: 8 saltos desde 1 llevan a ${decimalExacto(f8, v1.estado.resultado ?? 0n)} (ULP 0,125) y 8 saltos desde 2 llevan a ${decimalExacto(f8, v2.estado.resultado ?? 0n)} (ULP 0,25).`;
    },
  },
};

export const libreDeComaFlotante: EscenarioDeFlotante = {
  id: 'libre',
  titulo: 'Mesa libre de coma flotante',
  invitacion:
    'Elige cualquiera de los cinco formatos y cuatro modos de redondeo, pulsa un bit o escribe un decimal para ver su patrón y su error.',
  configuracion: {
    formato: 'binary32',
    modoOperacion: 'aritmetica',
    operacion: 'sumar',
    redondeo: 'mas-cercano-par',
    subnormales: true,
    a: codificar('binary32', '1.5'),
    b: codificar('binary32', '0.25'),
    textoOriginalA: '1.5',
    textoOriginalB: '0.25',
  },
  horizonte: 10,
  fotogramas: [0, 6],
};

export const escenariosDeComaFlotante: readonly [EscenarioDeFlotante, ...EscenarioDeFlotante[]] = [
  unDecimo,
  elHueco,
  cercaDelCero,
  sinResultado,
  restarCasiIguales,
  sumarEnOtroOrden,
  todosLosDeOchoBits,
  libreDeComaFlotante,
];
