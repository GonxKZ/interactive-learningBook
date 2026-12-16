/**
 * Ficha y escenas de la mesa `enteros` del laboratorio 1.
 *
 * Cada escena empieza justo antes del choque entre la intuición y los bits: las dos costuras del
 * círculo (acarreo frente a desbordamiento), la trampa de `-1 < 0u`, restar sumando el complemento,
 * extender con signo o con ceros, multiplicar en dos mitades y el mínimo sin opuesto.
 */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal, hexadecimal, leerConSigno } from '../comun/bits.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros } from './motor.ts';

export type EscenarioDeEnteros = Escenario<ConfiguracionDeEnteros, EstadoDeEnteros, AccionDeEnteros>;

export const fichaDeEnteros: FichaDeMesa = {
  id: 'lab01/enteros',
  titulo: 'Los mismos bits, dos graduaciones',
  resumen:
    'Un registro de 8, 16, 32 o 64 bits leído a la vez sin signo, en complemento a dos, como instrucción x86-64 y como expresión de C23.',
  representa: [
    'La aritmética modular en 8, 16, 32 y 64 bits, con la suma y la resta avanzando bit a bit con su acarreo.',
    'Las cuatro banderas CF, OF, SF y ZF de x86-64 contrastadas contra un procesador AMD Ryzen 9 8945HS en más de un millón de casos.',
    'Las promociones enteras, las conversiones aritméticas habituales y la conducta indefinida de C23 en LP64, contrastadas contra GCC 15.2 y Clang 21 con UBSan.',
  ],
  omite: [
    'La latencia de cada instrucción, los saltos condicionales y el acceso a memoria: aquí solo miramos los registros y las banderas.',
    'El resto de banderas de RFLAGS (paridad PF y acarreo auxiliar AF), que no intervienen en las comparaciones de enteros.',
  ],
  fuentes: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.2, §6.3.1.1, §6.3.1.8 y §6.5' },
    { recurso: 'intel-2026-sdm-vol1', lugar: 'tabla A-2 (banderas de estado)' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'fig. 3.1 (tipos escalares LP64)' },
    { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§2, tabla II' },
  ],
};

export const unoMasQueElMaximo: EscenarioDeEnteros = {
  id: 'uno-mas-que-el-maximo',
  titulo: 'Uno más que el máximo',
  invitacion:
    'Compara 127 + 1 con 255 + 1 en 8 bits, columna a columna. Mira qué bandera se enciende en cada suma.',
  configuracion: {
    anchura: 8,
    operacion: 'add',
    a: 0x7fn,
    b: 1n,
    signoA: 'con-signo',
    signoB: 'con-signo',
  },
  comparar: {
    rotulos: ['127 + 1 (0x7F + 0x01)', '255 + 1 (0xFF + 0x01)'],
    configuracion: {
      anchura: 8,
      operacion: 'add',
      a: 0xffn,
      b: 1n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    },
  },
  horizonte: 10,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿En qué suma se enciende el acarreo (CF) y en cuál el desbordamiento (OF)?',
    opciones: [
      'En 127 + 1 se enciende OF y no CF; en 255 + 1, al revés',
      'En las dos sumas se encienden CF y OF a la vez',
      'En 127 + 1 se enciende CF porque el resultado pasa a negativo',
    ],
    segun: 'las-dos-historias',
    correcta: ([primera, segunda]) => {
      const p = primera.estado.banderas;
      const s = segunda?.estado.banderas;
      return p.of === 1 && p.cf === 0 && s?.cf === 1 && s.of === 0 ? 0 : 1;
    },
    explicacion: ([primera, segunda]) => {
      const p = primera.estado;
      const s = segunda?.estado;
      const res1 = p.resultado ?? 0n;
      const res2 = s?.resultado ?? 0n;
      return `En 127 + 1 el patrón pasa a \`${hexadecimal(res1, 8)}\` (${decimal(res1)} sin signo, ${decimal(leerConSigno(res1, 8))} con signo): cruza la costura con signo (OF=${String(p.banderas.of)}) sin sacar acarreo (CF=${String(p.banderas.cf)}). En 255 + 1 pasa a \`${hexadecimal(res2, 8)}\`: saca acarreo (CF=${String(s?.banderas.cf ?? 0)}) y en complemento a dos hace −1 + 1 = 0, así que OF vale ${String(s?.banderas.of ?? 0)}.`;
    },
  },
};

export const menosUnoFrenteACero: EscenarioDeEnteros = {
  id: 'menos-uno-frente-a-cero',
  titulo: 'Menos uno frente a cero sin signo',
  invitacion:
    'Compara −1 con 0 en 32 bits: los mismos bits, pero en una historia el 0 es unsigned int y en la otra es int.',
  configuracion: {
    anchura: 32,
    operacion: 'cmp',
    a: 0xffff_ffffn,
    b: 0n,
    signoA: 'con-signo',
    signoB: 'sin-signo',
  },
  comparar: {
    rotulos: ['−1 < 0u (mezcla con y sin signo)', '−1 < 0 (dos int)'],
    configuracion: {
      anchura: 32,
      operacion: 'cmp',
      a: 0xffff_ffffn,
      b: 0n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    },
  },
  horizonte: 36,
  fotogramas: [0, 33],
  prediccion: {
    pregunta: '¿Qué devuelve en C23 la expresión `(int)-1 < 0u` frente a `(int)-1 < 0`?',
    opciones: [
      '0 en `(int)-1 < 0u` y 1 en `(int)-1 < 0`',
      '1 en las dos, porque −1 siempre es menor que 0',
      'Conducta indefinida al mezclar un entero con signo y otro sin signo',
    ],
    segun: 'las-dos-historias',
    correcta: ([mezcla, dosInt]) =>
      mezcla.estado.veredictoC.valor === 0n && dosInt?.estado.veredictoC.valor === 1n ? 0 : 1,
    explicacion: ([mezcla, dosInt]) =>
      `La máquina resta los mismos patrones y deja SF=${String(mezcla.estado.banderas.sf)}, OF=${String(mezcla.estado.banderas.of)} y CF=${String(mezcla.estado.banderas.cf)}. En C23, mezclar int y unsigned int convierte −1 en 4.294.967.295, así que −1 < 0u vale ${decimal(mezcla.estado.veredictoC.valor ?? 0n)}, mientras que con dos int vale ${decimal(dosInt?.estado.veredictoC.valor ?? 0n)}.`,
  },
};

export const restarEsGirar: EscenarioDeEnteros = {
  id: 'restar-es-girar',
  titulo: 'Restar es girar en sentido contrario',
  invitacion:
    'Sigue 3 − 5 en 8 bits: primero se invierte el 5, luego entra un acarreo de 1 y se suma bit a bit.',
  configuracion: {
    anchura: 8,
    operacion: 'sub',
    a: 3n,
    b: 5n,
    signoA: 'con-signo',
    signoB: 'con-signo',
  },
  horizonte: 12,
  fotogramas: [0, 1, 5, 9],
  prediccion: {
    pregunta: '¿Qué patrón y qué banderas deja 3 − 5 en 8 bits al calcularlo como 3 + (~5) + 1?',
    opciones: [
      '0xFE (254 sin signo, −2 con signo), con CF=1 y OF=0',
      '0xFE, con CF=0 y OF=1 porque el resultado es negativo',
      '0x02, porque el procesador toma la diferencia en valor absoluto',
    ],
    segun: 'esta-historia',
    correcta: ([final]) =>
      final.estado.resultado === 0xfen && final.estado.banderas.cf === 1 && final.estado.banderas.of === 0
        ? 0
        : 1,
    explicacion: ([final]) => {
      const res = final.estado.resultado ?? 0n;
      return `3 + \`0xFA\` + 1 da \`${hexadecimal(res, 8)}\`: leído sin signo cruzó el cero (CF=${String(final.estado.banderas.cf)}, pidió prestado), y en complemento a dos −2 cabe de sobra (OF=${String(final.estado.banderas.of)}).`;
    },
  },
};

export const alEnsanchar: EscenarioDeEnteros = {
  id: 'al-ensanchar',
  titulo: 'Al ensanchar de 8 a 32 bits',
  invitacion:
    'Parte del mismo byte 0xFB (−5 con signo, 251 sin signo) y ensánchalo a 32 bits con MOVSX y con MOVZX.',
  configuracion: {
    anchura: 8,
    hasta: 32,
    operacion: 'movsx',
    a: 0xfbn,
    b: 0n,
    signoA: 'con-signo',
    signoB: 'con-signo',
  },
  comparar: {
    rotulos: ['MOVSX (extensión de signo)', 'MOVZX (extensión de ceros)'],
    configuracion: {
      anchura: 8,
      hasta: 32,
      operacion: 'movzx',
      a: 0xfbn,
      b: 0n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    },
  },
  horizonte: 4,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿Qué bits aparecen en los 24 bits altos al ensanchar 0xFB de 8 a 32 bits?',
    opciones: [
      'Unos con MOVSX (conserva −5) y ceros con MOVZX (conserva 251)',
      'Ceros en las dos instrucciones, con el bit de signo movido al bit 31',
      'Unos en las dos instrucciones porque el bit 7 de 0xFB es 1',
    ],
    segun: 'las-dos-historias',
    correcta: ([conSigno, sinSigno]) =>
      conSigno.estado.resultado === 0xffff_fffbn && sinSigno?.estado.resultado === 0xfbn ? 0 : 1,
    explicacion: ([conSigno, sinSigno]) => {
      const r1 = conSigno.estado.resultado ?? 0n;
      const r2 = sinSigno?.estado.resultado ?? 0n;
      return `MOVSX copia el bit de signo (1) en los 24 bits nuevos y produce \`${hexadecimal(r1, 32)}\` (${decimal(leerConSigno(r1, 32))}), mientras que MOVZX rellena con ceros y da \`${hexadecimal(r2, 32)}\` (${decimal(r2)}).`;
    },
  },
};

export const multiplicarSinSitio: EscenarioDeEnteros = {
  id: 'multiplicar-sin-sitio',
  titulo: 'Multiplicar en dos mitades',
  invitacion:
    'Multiplica 0xF0 por 2 en 8 bits con MUL (sin signo: 240 × 2) y con IMUL (con signo: −16 × 2). Compara las dos mitades.',
  configuracion: {
    anchura: 8,
    operacion: 'mul',
    a: 0xf0n,
    b: 2n,
    signoA: 'sin-signo',
    signoB: 'sin-signo',
  },
  comparar: {
    rotulos: ['MUL (240 × 2 sin signo)', 'IMUL (−16 × 2 con signo)'],
    configuracion: {
      anchura: 8,
      operacion: 'imul',
      a: 0xf0n,
      b: 2n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    },
  },
  horizonte: 4,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿En qué se parecen y en qué difieren MUL e IMUL sobre los mismos bits 0xF0 y 0x02?',
    opciones: [
      'Los 8 bits bajos son 0xE0 en las dos; cambia la mitad alta y solo MUL enciende CF y OF',
      'Las dos mitades son distintas porque MUL e IMUL usan multiplicadores diferentes',
      'Las dos encienden CF y OF porque 0xF0 es mayor que 127',
    ],
    segun: 'las-dos-historias',
    correcta: ([sinSigno, conSigno]) => {
      const s = sinSigno.estado;
      const c = conSigno?.estado;
      return s.resultado === c?.resultado && s.alto !== c.alto && s.banderas.cf === 1 && c.banderas.cf === 0
        ? 0
        : 1;
    },
    explicacion: ([sinSigno, conSigno]) => {
      const s = sinSigno.estado;
      const c = conSigno?.estado;
      return `En los dos casos los 8 bits bajos son \`${hexadecimal(s.resultado ?? 0n, 8)}\`, pero la mitad alta vale \`${hexadecimal(s.alto ?? 0n, 8)}\` en MUL (480 no cabe en 8 bits, CF=OF=${String(s.banderas.cf)}) y \`${hexadecimal(c?.alto ?? 0n, 8)}\` en IMUL (−32 sí cabe en 8 bits con signo, CF=OF=${String(c?.banderas.cf ?? 0)}).`;
    },
  },
};

export const menosElMinimo: EscenarioDeEnteros = {
  id: 'menos-el-minimo',
  titulo: 'Negar el entero más negativo',
  invitacion:
    'Niega el mínimo con signo en 32 bits (INT_MIN) y compáralo con negar −128 en un signed char de 8 bits.',
  configuracion: {
    anchura: 32,
    operacion: 'neg',
    a: 0x8000_0000n,
    b: 0n,
    signoA: 'con-signo',
    signoB: 'con-signo',
  },
  comparar: {
    rotulos: ['−INT_MIN (32 bits, int)', '−(−128) (8 bits, signed char)'],
    configuracion: {
      anchura: 8,
      operacion: 'neg',
      a: 0x80n,
      b: 0n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    },
  },
  horizonte: 36,
  fotogramas: [0, 1, 33],
  prediccion: {
    pregunta: '¿Qué pasa al negar el menor entero con signo en la CPU y en C23?',
    opciones: [
      'En la CPU queda el mismo patrón con OF=1; en C23 es indefinido en int pero vale +128 en signed char',
      'En las dos historias la CPU devuelve el valor positivo porque suma uno al complemento',
      'En las dos historias es conducta indefinida en C23 porque el mínimo nunca tiene opuesto',
    ],
    segun: 'las-dos-historias',
    correcta: ([int32, char8]) => {
      const e32 = int32.estado;
      const e8 = char8?.estado;
      return e32.resultado === e32.a &&
        e32.banderas.of === 1 &&
        e32.veredictoC.veredicto === 'indefinida' &&
        e8?.veredictoC.veredicto === 'definida' &&
        e8.veredictoC.valor === 128n
        ? 0
        : 1;
    },
    explicacion: ([int32, char8]) => {
      const e32 = int32.estado;
      const e8 = char8?.estado;
      return `En x86-64, negar \`${hexadecimal(e32.a, 32)}\` vuelve a dar \`${hexadecimal(e32.resultado ?? 0n, 32)}\` con OF=${String(e32.banderas.of)}, y en C23 negar un int con valor INT_MIN es conducta indefinida. En cambio, un signed char con valor −128 se promueve primero a int, donde −(−128) vale ${decimal(e8?.veredictoC.valor ?? 0n)} sin desbordar.`;
    },
  },
};

export const libreDeEnteros: EscenarioDeEnteros = {
  id: 'libre',
  titulo: 'Mesa libre de enteros',
  invitacion:
    'Pulsa cualquier bit de A o B, cambia la operación o el signo en C y observa a la vez las banderas y el veredicto.',
  configuracion: {
    anchura: 8,
    operacion: 'add',
    a: 0x05n,
    b: 0xfbn,
    signoA: 'con-signo',
    signoB: 'con-signo',
  },
  horizonte: 12,
  fotogramas: [0, 8],
};

export const escenariosDeEnteros: readonly [EscenarioDeEnteros, ...EscenarioDeEnteros[]] = [
  unoMasQueElMaximo,
  menosUnoFrenteACero,
  restarEsGirar,
  alEnsanchar,
  multiplicarSinSitio,
  menosElMinimo,
  libreDeEnteros,
];
