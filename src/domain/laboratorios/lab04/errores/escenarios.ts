/** Las escenas de la mesa `errores`. Las respuestas salen siempre del motor. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { enumerar, numero } from '../comun/textos.ts';
import { leerEntero } from './bytes.ts';
import type { AccionDeErrores, ConfiguracionDeErrores, EstadoDeErrores } from './motor.ts';
import { enHexadecimal } from './narrar.ts';
import type { EstadoDeNada } from './nada.ts';
import type { Ancho, Instruccion } from './programa.ts';
import type { EleccionDeProteccion, Memoria } from './protecciones.ts';
import { sombraDe } from './sombra.ts';

type Escena = Escenario<ConfiguracionDeErrores, EstadoDeErrores, AccionDeErrores>;
type UnFinal = Final<EstadoDeErrores>;

const pide = (variable: string, bytes: number): Instruccion => ({ tipo: 'pedir', variable, bytes });
const libera = (variable: string): Instruccion => ({ tipo: 'liberar', variable });
const copia = (a: string, de: string): Instruccion => ({ tipo: 'copiar', de, a });
const olvida = (variable: string): Instruccion => ({ tipo: 'olvidar', variable });
const texto = (variable: string, suyo: string): Instruccion => ({ tipo: 'texto', variable, texto: suyo });
const escribe = (variable: string, desde: number, valor: number, ancho: Ancho = 1): Instruccion => ({
  tipo: 'escribir',
  variable,
  desde,
  ancho,
  valor,
});
const lee = (variable: string, desde: number, ancho: Ancho = 1): Instruccion => ({
  tipo: 'leer',
  variable,
  desde,
  ancho,
});
const enlaza = (en: string, desde: number, variable: string): Instruccion => ({
  tipo: 'enlazar',
  en,
  desde,
  variable,
});
const toma = (variable: string): Instruccion => ({ tipo: 'tomar', variable });
const suelta = (variable: string): Instruccion => ({ tipo: 'soltar', variable });
const ACABA: Instruccion = { tipo: 'terminar' };

const NADA: EleccionDeProteccion = { clase: 'nada' };
const ASAN: EleccionDeProteccion = { clase: 'sombra', cuarentena: true };
const MSAN: EleccionDeProteccion = { clase: 'valores' };
const TABLA: EleccionDeProteccion = { clase: 'generaciones', bits: 16, retira: true };
const CHERI: EleccionDeProteccion = { clase: 'capacidades', barrerCon: null };
const CHERI_QUE_REVOCA: EleccionDeProteccion = { clase: 'capacidades', barrerCon: 16 };

const con = (
  programa: readonly Instruccion[],
  ...protecciones: ConfiguracionDeErrores['protecciones']
): ConfiguracionDeErrores => ({ programa, protecciones });

const memoriaDe = ({ estado }: UnFinal, clase: Memoria['clase']): Memoria | undefined =>
  estado.puestos.map(({ memoria }) => memoria).find((una) => una.clase === clase);

const sinNada = (final: UnFinal): EstadoDeNada | null => {
  const memoria = memoriaDe(final, 'nada');
  return memoria?.clase === 'nada' ? memoria.estado : null;
};
/** Dónde apunta una variable sin protección; −1 si no existe. */
const direccionEn = (final: UnFinal, variable: string): number => sinNada(final)?.variables[variable] ?? -1;
/** El byte `desde` de lo que hay donde apunta una variable, sin protección. */
const byteEn = (final: UnFinal, variable: string, desde: number): number => {
  const estado = sinNada(final);
  return estado === null ? -1 : leerEntero(estado.asignador.memoria, direccionEn(final, variable) + desde, 1);
};
const letra = (codigo: number): string => `\`${String.fromCharCode(codigo)}\``;

/** La línea en la que ha parado cada protección, o `null` si no ha parado. */
const paradas = ({ estado }: UnFinal): readonly (number | null)[] =>
  estado.puestos.map(({ parado, respuestas }) => (parado ? (respuestas.at(-1)?.linea ?? null) : null));
const haParado = (final: UnFinal): boolean => paradas(final)[0] !== null;
const cuantosVivos = ({ estado }: UnFinal): number => estado.verdad.bloques.filter(({ vivo }) => vivo).length;

const INQUILINO: readonly Instruccion[] = [
  pide('ana', 24),
  texto('ana', 'Ana Ruiz Gil de Lugo'),
  copia('vieja', 'ana'),
  libera('ana'),
  lee('vieja', 16),
  pide('benito', 24),
  texto('benito', 'Benito Roca'),
  lee('vieja', 0),
  escribe('vieja', 0, 88),
  lee('benito', 0),
  ACABA,
];

const DOS_VECES: readonly Instruccion[] = [
  pide('a', 16),
  libera('a'),
  libera('a'),
  pide('b', 16),
  pide('c', 16),
  texto('b', 'para Ana'),
  texto('c', 'para Luis'),
  lee('b', 5),
];

const UN_BYTE: readonly Instruccion[] = [
  pide('nombre', 24),
  pide('otro', 16),
  texto('nombre', 'capas de tierra y piedra'),
  copia('sitio', 'otro'),
  libera('otro'),
  pide('nuevo', 16),
  libera('nuevo'),
  libera('nombre'),
];

const SALTO: readonly Instruccion[] = [
  pide('a', 24),
  pide('b', 24),
  escribe('b', 0, 5),
  escribe('a', 48, 9),
  lee('b', 0),
  libera('a'),
  libera('b'),
  ACABA,
];

const VUELVE_ENSEGUIDA: readonly Instruccion[] = [
  pide('vieja', 16),
  libera('vieja'),
  pide('nueva', 16),
  escribe('nueva', 0, 7),
  lee('vieja', 0),
  libera('nueva'),
  ACABA,
];

const RESTOS: readonly Instruccion[] = [
  pide('clave', 24),
  texto('clave', 'gato azul de Lugo 42'),
  libera('clave'),
  pide('total', 24),
  lee('total', 18),
  libera('total'),
  ACABA,
];

/** Dos bloques que se apuntan el uno al otro. `vuelve`: si el segundo enlace también cuenta. */
const pareja = (vuelve: boolean): readonly Instruccion[] => [
  pide('a', 16),
  escribe('a', 0, 1, 4),
  pide('b', 16),
  escribe('b', 0, 1, 4),
  enlaza('a', 8, 'b'),
  toma('b'),
  enlaza('b', 8, 'a'),
  ...(vuelve ? [toma('a'), suelta('a')] : [suelta('a'), suelta('b')]),
  olvida('a'),
  suelta('b'),
  olvida('b'),
  ACABA,
];

const HANDLES: readonly Instruccion[] = [
  pide('a', 16),
  pide('b', 16),
  copia('viejo', 'a'),
  libera('a'),
  pide('c', 16),
  texto('c', 'soy de c'),
  lee('viejo', 0),
  libera('viejo'),
  lee('c', 0),
  libera('b'),
  libera('c'),
  ACABA,
];

const DA_LA_VUELTA: readonly Instruccion[] = [
  pide('a', 16),
  copia('viejo', 'a'),
  libera('a'),
  pide('b', 16),
  libera('b'),
  pide('c', 16),
  texto('c', 'soy de c'),
  lee('viejo', 0),
  libera('c'),
  ACABA,
];

const SIN_TIEMPO: readonly Instruccion[] = [
  pide('p', 16),
  texto('p', 'lo de p'),
  copia('viejo', 'p'),
  libera('p'),
  pide('q', 16),
  texto('q', 'ahora es de q'),
  lee('viejo', 0),
  libera('q'),
  ACABA,
];

const TODO_MAL: readonly Instruccion[] = [
  pide('a', 16),
  pide('b', 16),
  lee('a', 0),
  escribe('a', 0, 65),
  escribe('a', 16, 66),
  libera('a'),
  lee('a', 8),
  ACABA,
];

const vecesQueSale = (final: UnFinal, direccion: number): readonly string[] =>
  (sinNada(final)?.reparto ?? [])
    .filter((uno) => uno.vivo && uno.direccion === direccion)
    .map(({ bloque }) => bloque);

export const escenariosDeErrores: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-inquilino-nuevo',
    titulo: 'El inquilino nuevo',
    invitacion:
      '`vieja` sigue llevando al bloque de Ana después de liberarlo. Mira qué lee antes de que se lo den a Benito y qué lee después.',
    configuracion: con(INQUILINO, NADA),
    comparar: { rotulos: ['Sin protección', 'AddressSanitizer'], configuracion: con(INQUILINO, ASAN) },
    horizonte: INQUILINO.length,
    fotogramas: [4, 7, 9],
    prediccion: {
      pregunta:
        '¿Qué letra acaba habiendo en `benito[0]`, si por ese puntero solo se ha escrito «Benito Roca»?',
      opciones: ['Una `B`', 'Una `X`', 'Una `A`'],
      segun: 'esta-historia',
      correcta: ([final]) => ['B', 'X', 'A'].indexOf(String.fromCharCode(byteEn(final, 'benito', 0))),
      explicacion: ([final]) =>
        `Hay una ${letra(byteEn(final, 'benito', 0))}. \`vieja\` y \`benito\` guardan la misma dirección, el byte ${numero(direccionEn(final, 'vieja'))}, así que escribir por el puntero viejo cambia los datos del dueño nuevo. Ninguna de las dos líneas falla. Lo raro se ve mucho después, en un sitio que no tiene la culpa.`,
    },
  },
  {
    id: 'dos-veces-no',
    titulo: 'Dos veces no',
    invitacion:
      'El programa libera `a` dos veces. Sigue la lista de libres: después de la segunda, el bloque se apunta a sí mismo.',
    configuracion: con(DOS_VECES, NADA),
    comparar: { rotulos: ['Sin protección', 'AddressSanitizer'], configuracion: con(DOS_VECES, ASAN) },
    horizonte: DOS_VECES.length,
    fotogramas: [2, 3, 5],
    prediccion: {
      pregunta: '¿Dónde caen `b` y `c`, los dos bloques que se piden después?',
      opciones: ['Cada uno en un sitio', 'Los dos en el mismo'],
      segun: 'esta-historia',
      correcta: ([final]) => (direccionEn(final, 'b') === direccionEn(final, 'c') ? 1 : 0),
      explicacion: ([final]) =>
        `En el byte ${numero(direccionEn(final, 'c'))} viven ahora ${enumerar(vecesQueSale(final, direccionEn(final, 'c')))}. Al liberarlo dos veces, el bloque se quedó en la lista apuntándose a sí mismo, y la lista lo entrega cada vez que se le pide uno. Lo que se escribe en \`c\` aparece en \`b\`. glibc deja una marca en los bloques pequeños que libera, y con dos \`free\` seguidos la ve y para el programa. Si entre los dos se escribe encima de la marca, pasa lo que has visto aquí.`,
    },
  },
  {
    id: 'un-byte-de-mas',
    titulo: 'Un byte de más',
    invitacion:
      'El texto «capas de tierra y piedra» tiene 24 letras, y su bloque, 24 bytes. Falta sitio para el cero del final. Mira en qué byte cae y para qué servía ese byte.',
    configuracion: con(UN_BYTE, NADA),
    comparar: { rotulos: ['Sin protección', 'AddressSanitizer'], configuracion: con(UN_BYTE, ASAN) },
    horizonte: UN_BYTE.length,
    fotogramas: [2, 3, 5],
    prediccion: {
      pregunta:
        '¿Se aprovecha el sitio de `otro` cuando, después de liberarlo, se pide un bloque igual de grande?',
      opciones: ['Sí, `nuevo` cae en el mismo sitio', 'No, ese sitio se pierde'],
      segun: 'esta-historia',
      correcta: ([final]) => (direccionEn(final, 'nuevo') === direccionEn(final, 'sitio') ? 0 : 1),
      explicacion: ([final]) =>
        `\`otro\` estaba en el byte ${numero(direccionEn(final, 'sitio'))} y \`nuevo\` cae en el ${numero(direccionEn(final, 'nuevo'))}. El cero del texto puso a cero la cabecera de \`otro\`, que decía cuánto medía. Cuando \`free\` la leyó, no supo en qué lista ponerlo. El error está en el \`strcpy\` y se nota en un \`free\` que es correcto. glibc mira ese tamaño antes de fiarse, y ahí para el programa. Con \`-O2\`, el GCC de Ubuntu vigila además el \`strcpy\`, y lo para antes.`,
    },
  },
  {
    id: 'la-sombra',
    titulo: 'Ocho bytes resumidos en uno',
    invitacion:
      'AddressSanitizer mira un byte de sombra antes de cada acceso. El bloque tiene 13 bytes, y los cinco últimos no llenan un grupo de ocho.',
    configuracion: con(
      [
        pide('v', 13),
        escribe('v', 0, 7),
        escribe('v', 8, 7, 4),
        escribe('v', 12, 7),
        escribe('v', 13, 7),
        ACABA,
      ],
      ASAN,
    ),
    horizonte: 6,
    fotogramas: [1, 4, 5],
    prediccion: {
      pregunta: '¿Qué vale el byte de sombra que cubre `v[8]` y los siete bytes siguientes?',
      opciones: ['`00`: se puede tocar', '`05`: valen los cinco primeros', '`fa`: está prohibido'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const memoria = memoriaDe(final, 'sombra');
        const sombra =
          memoria?.clase === 'sombra'
            ? sombraDe(memoria.estado, (memoria.estado.variables['v'] ?? 0) + 8)
            : -1;
        return ['00', '05', 'fa'].indexOf(enHexadecimal(sombra));
      },
      explicacion: ([final]) =>
        `Un cero querría decir que valen los ocho, y un número del 1 al 7, que solo valen los primeros. Por eso \`v[12]\` pasa y la línea ${numero(paradas(final)[0] ?? 0)}, que escribe en \`v[13]\`, para el programa, aunque los dos bytes están en el mismo grupo.`,
    },
  },
  {
    id: 'saltar-la-zona-roja',
    titulo: 'Un salto más largo que la zona roja',
    invitacion:
      '`a[48]` está muy lejos del final de `a`, tanto que cae dentro de `b`. Compara lo que mira la sombra con lo que mira un puntero que lleva sus límites.',
    configuracion: con(SALTO, ASAN),
    comparar: { rotulos: ['AddressSanitizer', 'CHERI'], configuracion: con(SALTO, CHERI) },
    horizonte: SALTO.length,
    fotogramas: [2, 4, 5],
    prediccion: {
      pregunta: '¿Cuál de los dos para el programa cuando escribe en `a[48]`?',
      opciones: ['Los dos', 'Solo AddressSanitizer', 'Solo CHERI', 'Ninguno'],
      segun: 'las-dos-historias',
      correcta: ([asan, cheri]) => (haParado(asan) ? (haParado(cheri) ? 0 : 1) : haParado(cheri) ? 2 : 3),
      explicacion: ([, cheri]) =>
        `La sombra contesta si esa dirección se puede tocar, y se puede: es un byte de \`b\`, que está vivo. No sabe por qué puntero se ha llegado. La capacidad de \`a\` sí lleva escrito dónde acaba su bloque. Ese byte queda fuera, y CHERI para en la línea ${numero(paradas(cheri)[0] ?? 0)}.`,
    },
  },
  {
    id: 'la-cuarentena',
    titulo: 'Lo liberado, en cuarentena',
    invitacion:
      'Las dos historias usan AddressSanitizer. En la segunda, lo que se libera se puede volver a entregar enseguida.',
    configuracion: con(VUELVE_ENSEGUIDA, ASAN),
    comparar: {
      rotulos: ['Con cuarentena', 'Sin cuarentena'],
      configuracion: con(VUELVE_ENSEGUIDA, { clase: 'sombra', cuarentena: false }),
    },
    horizonte: VUELVE_ENSEGUIDA.length,
    fotogramas: [2, 3, 5],
    prediccion: {
      pregunta: '¿Ve AddressSanitizer que el programa lee por el puntero viejo?',
      opciones: ['En las dos historias', 'Solo con cuarentena', 'Solo sin cuarentena', 'En ninguna'],
      segun: 'las-dos-historias',
      correcta: ([llena, vacia]) => (haParado(llena) ? (haParado(vacia) ? 0 : 1) : haParado(vacia) ? 2 : 3),
      explicacion: ([llena]) =>
        `La sombra solo dice cómo está ese sitio ahora. Si ya es de otro bloque, está bien tocarlo. La cuarentena retrasa ese momento: mientras el bloque viejo espera, cualquier acceso a él se ve, y aquí para en la línea ${numero(paradas(llena)[0] ?? 0)}. La de verdad también se acaba llenando, y entonces los más viejos salen.`,
    },
  },
  {
    id: 'lo-que-nadie-ha-escrito',
    titulo: 'Lo que nadie ha escrito',
    invitacion:
      'El programa pide `total` y decide con él sin haber escrito nada. Compara lo que encuentra cada uno en ese byte.',
    configuracion: con(RESTOS, NADA, ASAN, MSAN),
    horizonte: RESTOS.length,
    fotogramas: [3, 4, 5],
    prediccion: {
      pregunta: '¿Quién se da cuenta de que `total[18]` no tiene ningún valor?',
      opciones: ['Los dos sanitizadores', 'Solo AddressSanitizer', 'Solo MemorySanitizer', 'Ninguno'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const [, asan, msan] = paradas(final);
        return asan === null ? (msan === null ? 3 : 2) : msan === null ? 1 : 0;
      },
      explicacion: ([final]) =>
        `Sin protección, el programa lee ${letra(byteEn(final, 'total', 18))}, un resto de la clave que había antes. AddressSanitizer lee el relleno \`be\` y sigue: el byte es de un bloque vivo, y a él le basta. De los tres, solo MemorySanitizer lleva la cuenta de qué bytes se han escrito.`,
    },
  },
  {
    id: 'un-ciclo-no-se-suelta',
    titulo: 'Dos bloques que se sujetan',
    invitacion:
      'Cada bloque lleva la cuenta de cuántos punteros van a él, y se libera cuando llega a cero. Mira la cuenta de los dos después de soltar `a` y `b`.',
    configuracion: con(pareja(true), ASAN),
    comparar: {
      rotulos: ['Los dos enlaces cuentan', 'El de vuelta no cuenta'],
      configuracion: con(pareja(false), ASAN),
    },
    horizonte: pareja(true).length,
    fotogramas: [8, 9, 12],
    prediccion: {
      pregunta: '¿Cuántos de los dos bloques quedan sin liberar cuando los dos enlaces cuentan?',
      opciones: ['Ninguno', 'Uno', 'Los dos'],
      segun: 'esta-historia',
      correcta: ([final]) => cuantosVivos(final),
      explicacion: ([final]) =>
        `${['No queda ninguno', 'Queda uno', 'Quedan los dos'][cuantosVivos(final)] ?? ''}. Al soltar las dos variables, a cada bloque todavía lo sujeta el otro, y ninguna cuenta llega a cero. Nadie más puede llegar a ellos. LeakSanitizer los encuentra porque no mira las cuentas: busca qué bloques se alcanzan desde las variables. Si el enlace de vuelta no cuenta, los dos se liberan.`,
    },
  },
  {
    id: 'el-numero-de-generacion',
    titulo: 'El número de generación',
    invitacion:
      'Una tabla de cuatro huecos. `viejo` y `c` llevan al mismo hueco: fíjate en el otro número que lleva cada uno.',
    configuracion: con(HANDLES, TABLA),
    comparar: { rotulos: ['Handles con generación', 'Punteros'], configuracion: con(HANDLES, NADA) },
    horizonte: HANDLES.length,
    fotogramas: [4, 5, 8],
    prediccion: {
      pregunta: '¿Qué pasa al leer por `viejo` cuando su hueco ya es de `c`?',
      opciones: ['Lee los datos de `c`', 'La tabla se niega y el programa sigue', 'El programa se para'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        if (haParado(final)) return 2;
        return final.estado.puestos.some(({ respuestas }) => respuestas.length > 0) ? 1 : 0;
      },
      explicacion: ([final]) =>
        `Al liberar \`a\`, el hueco cambió de generación, y \`viejo\` se quedó con la anterior. La tabla se niega en las líneas ${enumerar((final.estado.puestos[0]?.respuestas ?? []).map(({ linea }) => numero(linea)))}. Un puntero no lleva ese segundo número, y habría leído los datos de \`c\` y liberado su bloque.`,
    },
  },
  {
    id: 'cuando-se-acaban-los-numeros',
    titulo: 'Cuando se acaban las generaciones',
    invitacion:
      'Aquí el contador tiene un solo bit: después del 1 vuelve el 0. En la segunda historia, un hueco que ha gastado sus números no se entrega más.',
    configuracion: con(DA_LA_VUELTA, { clase: 'generaciones', bits: 1, retira: false }),
    comparar: {
      rotulos: ['El contador vuelve a empezar', 'El hueco se retira'],
      configuracion: con(DA_LA_VUELTA, { clase: 'generaciones', bits: 1, retira: true }),
    },
    horizonte: DA_LA_VUELTA.length,
    fotogramas: [3, 5, 8],
    prediccion: {
      pregunta: '¿En qué historia acepta la tabla el handle viejo?',
      opciones: [
        'En las dos',
        'Solo si el contador vuelve a empezar',
        'Solo si el hueco se retira',
        'En ninguna',
      ],
      segun: 'las-dos-historias',
      correcta: ([vuelve, retira]) => {
        const acepta = ({ estado }: UnFinal): boolean =>
          estado.puestos.every(({ respuestas }) => respuestas.length === 0);
        return acepta(vuelve) ? (acepta(retira) ? 0 : 1) : acepta(retira) ? 2 : 3;
      },
      explicacion: ([, retira]) =>
        `Después de dos liberaciones, un contador de un bit vale lo mismo que al principio, y el handle de \`a\` parece recién hecho. Con 16 bits hacen falta ${numero(2 ** 16)} liberaciones del mismo hueco. Retirarlo cuesta un hueco y quita el problema: en la segunda historia, la tabla se niega en la línea ${numero(retira.estado.puestos[0]?.respuestas[0]?.linea ?? 0)}.`,
    },
  },
  {
    id: 'los-limites-no-saben-de-tiempo',
    titulo: 'Los límites no saben de tiempo',
    invitacion:
      'La capacidad `viejo` tiene sus límites en regla, pero su bloque ya es de otro. En la segunda historia, un barrido busca las capacidades que llevan a lo liberado.',
    configuracion: con(SIN_TIEMPO, CHERI),
    comparar: {
      rotulos: ['Solo límites', 'Con revocación'],
      configuracion: con(SIN_TIEMPO, CHERI_QUE_REVOCA),
    },
    horizonte: SIN_TIEMPO.length,
    fotogramas: [4, 6, 7],
    prediccion: {
      pregunta: '¿En qué historia se para el programa al leer por `viejo`?',
      opciones: ['En las dos', 'Solo con los límites', 'Solo con revocación', 'En ninguna'],
      segun: 'las-dos-historias',
      correcta: ([limites, revoca]) =>
        haParado(limites) ? (haParado(revoca) ? 0 : 1) : haParado(revoca) ? 2 : 3,
      explicacion: ([, revoca]) =>
        `Los límites dicen qué bytes puede tocar un puntero, y esos bytes son los mismos antes y después de liberar. Para el tiempo hace falta algo más: guardar lo liberado, buscar en toda la memoria las capacidades que llevan ahí y quitarles la etiqueta antes de volver a entregarlo. Así \`viejo\` se queda sin la suya, y el programa para en la línea ${numero(paradas(revoca)[0] ?? 0)}.`,
    },
  },
  {
    id: 'cada-una-ve-lo-suyo',
    titulo: 'Cada una ve lo suyo',
    invitacion:
      'El mismo programa, con tres errores, ejecutado de cinco maneras. Apunta en qué línea se para cada una.',
    configuracion: con(TODO_MAL, NADA, ASAN, MSAN, TABLA, CHERI),
    horizonte: TODO_MAL.length,
    fotogramas: [3, 5, 7],
    prediccion: {
      pregunta: '¿Cuántas de las cuatro protecciones paran el programa en su primer error?',
      opciones: ['Ninguna', 'Una', 'Dos', 'Las cuatro'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const primera = final.estado.faltas[0]?.linea;
        const cuantas = paradas(final).filter((linea) => linea !== null && linea === primera).length;
        return Math.min(cuantas, 3);
      },
      explicacion: ([final]) =>
        `Los errores están en las líneas ${enumerar(final.estado.faltas.map(({ linea }) => numero(linea)))}. El primero, decidir con un byte sin valor, lo ve MemorySanitizer y ninguna otra de las cuatro. Los handles no miran si un acceso se sale de su casilla, y sin protección el programa llega hasta el final.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Escribe tu propio programa, línea a línea, y mira quién se da cuenta. Prueba a buscar un error que solo vea una de ellas.',
    configuracion: con(
      [pide('a', 16), copia('b', 'a'), escribe('a', 0, 65), libera('a')],
      NADA,
      ASAN,
      MSAN,
      TABLA,
      CHERI_QUE_REVOCA,
    ),
    horizonte: 40,
    fotogramas: [1, 3, 4],
  },
];
