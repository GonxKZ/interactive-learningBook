/** La ficha y las escenas de la mesa `coma-flotante`. */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { laQueSeCumple } from '../comun/apuestas.ts';
import { decodificar, legible, valorDe } from '../comun/flotante.ts';
import { compararRacionales, restarRacionales, type Racional, enPocasCifras } from '../comun/racional.ts';
import type { AccionDeFlotante, ConfiguracionDeFlotante, Dato, EstadoDeFlotante, Linea } from './estado.ts';
import { bitsDe, censoHasta, enterosVistos, formatoDe, recorrido, variable } from './programa.ts';

export const fichaDeFlotante: FichaDeMesa = {
  id: 'lab01/coma-flotante',
  titulo: 'Los números que existen',
  resumen:
    'Un programa corto con números de coma flotante. En cada cuenta se ve el resultado exacto, las dos marcas de la regla entre las que cae y la que se guarda.',
  representa: [
    'Sumar, restar, multiplicar y dividir en binary16, binary32 y binary64, con los cuatro modos de redondeo, los `NaN` y los avisos, igual que un procesador x86-64 bit a bit.',
    'Dos formatos que ese procesador no sabe operar, bfloat16 y uno de 8 bits, comprobados con la aritmética de LLVM.',
    'Las etapas de un circuito: separar, alinear, operar con enteros, normalizar, redondear con tres bits de más y juntar.',
    'Lo que valdría cada variable si nunca se hubiera redondeado, calculado con fracciones exactas.',
    'Los números escritos en el programa, que el compilador redondea siempre al más cercano.',
  ],
  omite: [
    'Cómo es el circuito por dentro. Uno de verdad adelanta trabajo, y hace a la vez caminos distintos según lo lejos que estén los exponentes. El número que sale es el mismo.',
    'Las cuentas que el compilador hace de otra manera si se le deja: con `-ffast-math` puede cambiar el orden de las sumas, y donde hay FMA puede unir una multiplicación y una suma y redondear una vez en lugar de dos.',
    'El aviso de operando subnormal, que es propio de x86 y no está en la norma.',
    'La raíz cuadrada, que también redondea al más cercano, y las funciones como el seno, en las que eso no está garantizado.',
  ],
  fuentes: [
    { recurso: 'ref-ieee-754-2019', lugar: '§3.4, §4.3, §6 y §7' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§4.8, §10.2.3.3 y §10.2.3.4' },
    { recurso: 'goldberg-1991-floating-point', lugar: 'teorema 8, p. 221, y teorema 11, p. 229' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 8, comparaciones con NaN' },
  ],
};

export type EscenarioDeFlotante = Escenario<ConfiguracionDeFlotante, EstadoDeFlotante, AccionDeFlotante>;

const dato = (nombre: string, texto = nombre): Dato => ({ nombre, texto });

const OPERACIONES = { '+': 'sumar', '-': 'restar', '*': 'multiplicar', '/': 'dividir' } as const;

/** Las líneas del programa escritas como en C: `s = a + b`, `s = t` o `s == c`. */
function programa(...textos: readonly string[]): readonly Linea[] {
  return textos.map((texto): Linea => {
    const [en = '', igual, a = '', signo, b = ''] = texto.split(' ');
    if (igual === '==') return { clase: 'compara', a: en, b: a };
    const operacion =
      signo === '+' || signo === '-' || signo === '*' || signo === '/' ? OPERACIONES[signo] : null;
    return operacion === null ? { clase: 'copia', en, de: a } : { clase: 'cuenta', en, operacion, a, b };
  });
}

const EN_FLOAT = { formato: 'binary32', modo: 'al-par', subnormales: true, porDentro: true } as const;
const EN_DOUBLE = { ...EN_FLOAT, formato: 'binary64' } as const;

const valor = (estado: EstadoDeFlotante, nombre: string): Racional | null =>
  valorDe(formatoDe(estado), bitsDe(estado, nombre));
const escrito = (estado: EstadoDeFlotante, nombre: string): string =>
  legible(formatoDe(estado), bitsDe(estado, nombre));
/** Lo que ha contestado la última comparación del programa. */
const respuesta = ({ respuestas }: EstadoDeFlotante): boolean | null => respuestas.at(-1) ?? null;
const mismoValor = (a: Racional | null, b: Racional | null): boolean =>
  a !== null && b !== null && compararRacionales(a, b) === 0;
const loQueCrece = (estado: EstadoDeFlotante): Racional | null => {
  const [antes, despues] = [valor(estado, 'x'), valor(estado, 's')];
  return antes === null || despues === null ? null : restarRacionales(despues, antes);
};
const enFrase = (numero: Racional | null): string => (numero === null ? '`NaN`' : enPocasCifras(numero, 5));

/* Las escenas ------------------------------------------------------------------------------------- */

const SUMA = programa('s = a + b', 's == c');
const DECIMOS = [dato('a', '0.1'), dato('b', '0.2'), dato('c', '0.3')];

const unDecimo: EscenarioDeFlotante = {
  id: 'un-decimo',
  titulo: 'Un décimo no existe',
  invitacion:
    'Se suman `0.1` y `0.2` y se pregunta si dan `0.3`, primero con `double` y al lado con `float`. Abre cada variable y mira el número que guarda de verdad.',
  configuracion: { ...EN_DOUBLE, datos: DECIMOS, lineas: SUMA },
  comparar: {
    rotulos: ['Con double', 'Con float'],
    configuracion: { ...EN_FLOAT, datos: DECIMOS, lineas: SUMA },
  },
  horizonte: 7,
  fotogramas: [0, 2, 5, 7],
  prediccion: {
    pregunta: '¿Qué contesta `0.1 + 0.2 == 0.3`?',
    opciones: [
      'Que sí en los dos',
      'Que no con `double` y que sí con `float`',
      'Que sí con `double`, que tiene más cifras, y que no con `float`',
      'Que no en ninguno',
    ],
    segun: 'las-dos-historias',
    correcta: ([conDouble, conFloat]) => {
      const [d, f] = [respuesta(conDouble.estado), respuesta(conFloat.estado)];
      return laQueSeCumple(
        d === true && f === true,
        d === false && f === true,
        d === true && f === false,
        d === false && f === false,
      );
    },
    explicacion: ([{ estado: d }, { estado: f }]) =>
      `Ni 0,1 ni 0,2 ni 0,3 existen en binario: se guarda el número más cercano a cada uno. Con \`double\`, los errores de 0,1 y 0,2 dejan la suma justo en medio de dos marcas. El empate se lo lleva la de arriba, ${escrito(d, 's')}, y ${escrito(d, 'c')} es la de abajo. Con \`float\` la suma tampoco cae en una marca, pero la más cercana es la de ${escrito(f, 'c')}. Es casualidad: con \`0.1 + 0.6 == 0.7\` pasa al revés.`,
  },
};

const MAS_UNO = programa('s = x + 1');

const elHueco: EscenarioDeFlotante = {
  id: 'el-hueco',
  titulo: 'Sumar uno y que no cambie nada',
  invitacion:
    'Se le suma 1 a 16\u202F777\u202F216 y, al lado, a 16\u202F777\u202F218, los dos en `float`. Mira en la regla dónde cae cada resultado exacto.',
  configuracion: { ...EN_FLOAT, datos: [dato('x', '16777216'), dato('1')], lineas: MAS_UNO },
  comparar: {
    rotulos: ['16\u202F777\u202F216 + 1', '16\u202F777\u202F218 + 1'],
    configuracion: { ...EN_FLOAT, datos: [dato('x', '16777218'), dato('1')], lineas: MAS_UNO },
  },
  horizonte: 6,
  fotogramas: [0, 2, 5, 6],
  prediccion: {
    pregunta: '¿Cuánto crece cada número?',
    opciones: [
      'Los dos crecen 1',
      'Ninguno crece',
      'El primero no crece y el segundo crece 2',
      'Los dos crecen 2',
    ],
    segun: 'las-dos-historias',
    correcta: ([primera, segunda]) => {
      const [uno, dos] = [loQueCrece(primera.estado), loQueCrece(segunda.estado)].map((cuanto) =>
        cuanto?.den === 1n ? Number(cuanto.num) : null,
      );
      return laQueSeCumple(
        uno === 1 && dos === 1,
        uno === 0 && dos === 0,
        uno === 0 && dos === 2,
        uno === 2 && dos === 2,
      );
    },
    explicacion: ([{ estado: uno }, { estado: dos }]) =>
      `A partir de 16\u202F777\u202F216, que es 2²⁴, los \`float\` van de dos en dos. Sumar 1 deja el resultado justo en medio de un hueco, y en un empate gana la marca con el último bit a 0. Una vez es la de abajo, ${escrito(uno, 's')}, y la otra es la de arriba, ${escrito(dos, 's')}. El primer número crece ${enFrase(loQueCrece(uno))} y el segundo, ${enFrase(loQueCrece(dos))}.`,
  },
};

const MITADES = {
  formato: 'ocho-bits',
  modo: 'al-par',
  porDentro: false,
  datos: [dato('x', '0.1015625'), dato('2')],
  lineas: programa(...Array.from({ length: 6 }, () => 'x = x / 2')),
} as const;

const cercaDelCero: EscenarioDeFlotante = {
  id: 'cerca-del-cero',
  titulo: 'Dividir entre dos hasta que no quede nada',
  invitacion:
    'Un número pequeño del formato de 8 bits se divide entre dos seis veces. Al lado, lo mismo sin subnormales. Fíjate en los tres bits de la fracción.',
  configuracion: { ...MITADES, subnormales: true },
  comparar: {
    rotulos: ['Con subnormales', 'Sin subnormales'],
    configuracion: { ...MITADES, subnormales: false },
  },
  horizonte: 6,
  fotogramas: [0, 2, 3, 6],
  prediccion: {
    pregunta: '¿Qué queda en `x` después de dividir entre dos seis veces?',
    opciones: [
      'Su sesentaicuatroava parte exacta, en los dos',
      'Con subnormales, un número que ya no es el exacto, y sin ellos, un 0',
      'Un 0 en los dos',
    ],
    segun: 'las-dos-historias',
    correcta: (finales) => {
      const [con, sin] = finales.map(({ estado }) => {
        const queda = valor(estado, 'x');
        if (queda === null) return null;
        if (queda.num === 0n) return 'cero';
        return mismoValor(queda, variable(estado, 'x')?.exacto ?? null) ? 'exacto' : 'otro';
      });
      return laQueSeCumple(
        con === 'exacto' && sin === 'exacto',
        con === 'otro' && sin === 'cero',
        con === 'cero' && sin === 'cero',
      );
    },
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `Mientras el exponente puede bajar, dividir entre dos no toca la fracción y la cuenta es exacta. Cuando ya no puede, son los bits los que se corren a la derecha, y el que se cae por el borde obliga a redondear. Al final queda un solo bit a 1, que vale ${enFrase(valor(con, 'x'))}, y tendría que haber ${enFrase(variable(con, 'x')?.exacto ?? null)}. Otra división más y da 0. Sin subnormales, \`x\` pasa a ${escrito(sin, 'x')} en cuanto se acaba el exponente.`,
  },
};

const RESTA = programa('d = x - y', 'x == y', 'd == 0');
const CERCANOS = [dato('x', '1.2e-38'), dato('y', '1.18e-38'), dato('0')];

const laRestaQueDaCero: EscenarioDeFlotante = {
  id: 'la-resta-que-da-cero',
  titulo: 'Lo que hay entre el cero y el primer número',
  invitacion:
    'Se restan dos `float` muy pequeños y distintos. Al lado, la misma resta con los subnormales apagados, como los ponen muchos programas de sonido y de gráficos para ir más deprisa.',
  configuracion: { ...EN_FLOAT, datos: CERCANOS, lineas: RESTA },
  comparar: {
    rotulos: ['Con subnormales', 'Sin subnormales'],
    configuracion: { ...EN_FLOAT, subnormales: false, datos: CERCANOS, lineas: RESTA },
  },
  horizonte: 8,
  fotogramas: [0, 4, 6, 8],
  prediccion: {
    pregunta: '¿Puede dar cero `x - y` si `x` e `y` son distintos?',
    opciones: [
      'No, en ninguno de los dos casos',
      'Solo con los subnormales apagados',
      'Sí, en los dos casos, porque son demasiado pequeños',
    ],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => {
      const distintos = [con, sin].every(({ estado }) => estado.respuestas[1] === false);
      const [a, b] = [respuesta(con.estado), respuesta(sin.estado)];
      return laQueSeCumple(
        distintos && a === false && b === false,
        distintos && a === false && b === true,
        distintos && a === true && b === true,
      );
    },
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `La diferencia es ${escrito(con, 'd')}, más pequeña que el menor número normal. Los subnormales están para llenar ese hueco, y con ellos una resta solo da cero si los dos números son iguales. Sin ellos se guarda ${escrito(sin, 'd')}. Un programa que comprueba \`x != y\` antes de dividir entre \`x - y\` acaba dividiendo entre cero.`,
  },
};

const SEGUIR = programa('r = a / b', 's = r + 1', 't = 1 / s', 't == t');

const sinResultado: EscenarioDeFlotante = {
  id: 'sin-resultado',
  titulo: 'Dividir entre cero y seguir',
  invitacion:
    'Dos divisiones entre cero: 0/0 y, al lado, 1/−0. El programa sigue adelante con lo que haya salido: le suma 1, divide 1 entre eso y compara el final consigo mismo.',
  configuracion: { ...EN_FLOAT, datos: [dato('a', '0'), dato('b', '0'), dato('1')], lineas: SEGUIR },
  comparar: {
    rotulos: ['0 / 0', '1 / −0'],
    configuracion: { ...EN_FLOAT, datos: [dato('a', '1'), dato('b', '-0'), dato('1')], lineas: SEGUIR },
  },
  horizonte: 12,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué hay en `t` al final de cada cuenta?',
    opciones: [
      'Un `NaN` en las dos',
      'Un `NaN` con 0/0 y un infinito con 1/−0',
      'Un `NaN` con 0/0 y un número corriente con 1/−0',
      'Nada, porque el programa se para en la división',
    ],
    segun: 'las-dos-historias',
    correcta: (finales) => {
      const [ceros, uno] = finales.map(({ estado }) =>
        (variable(estado, 't')?.patron ?? null) === null
          ? 'nada'
          : decodificar(formatoDe(estado), bitsDe(estado, 't')).clase,
      );
      return laQueSeCumple(
        ceros === 'nan' && uno === 'nan',
        ceros === 'nan' && uno === 'infinito',
        ceros === 'nan' && uno !== 'nan' && uno !== 'infinito' && uno !== 'nada',
        ceros === 'nada' && uno === 'nada',
      );
    },
    explicacion: ([{ estado: ceros }, { estado: uno }]) =>
      `0/0 no tiene respuesta y da ${escrito(ceros, 'r')}, que pasa por la suma y por la división y llega al final. Al compararlo consigo mismo contesta que no es igual. 1/−0 da ${escrito(uno, 'r')}, y sumarle 1 lo deja como estaba. Pero 1 entre ${escrito(uno, 's')} es ${escrito(uno, 't')}, un número con el que se puede seguir calculando. En ninguna de las dos se para el programa. Eso pasa, en x86-64, al dividir enteros.`,
  },
};

const PEQUENO = [dato('1'), dato('x', '1e-15')];

const restarCasiIguales: EscenarioDeFlotante = {
  id: 'restar-casi-iguales',
  titulo: 'Restar dos números casi iguales',
  invitacion:
    'A un número muy pequeño se le suma 1 y luego se le quita, así que tendría que quedar igual. Al lado se restan antes los unos. Mira en cuál se pierden las cifras.',
  configuracion: { ...EN_DOUBLE, datos: PEQUENO, lineas: programa('t = 1 + x', 'r = t - 1') },
  comparar: {
    rotulos: ['Restar al final', 'Restar antes'],
    configuracion: { ...EN_DOUBLE, datos: PEQUENO, lineas: programa('t = 1 - 1', 'r = x + t') },
  },
  horizonte: 12,
  fotogramas: [0, 5, 6, 12],
  prediccion: {
    pregunta: '¿Qué cuenta es la que redondea en `(1 + x) - 1`?',
    opciones: [
      'La suma: la resta sale exacta',
      'La resta: al quitar lo que tienen igual se queda sin cifras',
      'Las dos, y los errores se juntan',
      'Ninguna: `r` acaba valiendo lo mismo que `x`',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [t, r, uno, x] = ['t', 'r', '1', 'x'].map((nombre) => valor(estado, nombre));
      if (!t || !r || !uno || !x) return -1;
      const sumaExacta = mismoValor(restarRacionales(t, uno), x);
      const restaExacta = mismoValor(restarRacionales(t, uno), r);
      return laQueSeCumple(
        !sumaExacta && restaExacta,
        sumaExacta && !restaExacta,
        !sumaExacta && !restaExacta,
        sumaExacta && restaExacta,
      );
    },
    explicacion: ([{ estado }]) =>
      `Junto al 1, los \`double\` están separados por 2,2204 × 10⁻¹⁶, y \`x\` se redondea a un número entero de esos huecos. Ahí se pierde casi todo. La resta es exacta, y solo deja a la vista lo que ya se había perdido: \`r\` vale ${escrito(estado, 'r')} y tendría que valer ${escrito(estado, 'x')}. Cambiando el orden no se pierde nada.`,
  },
};

const SUMANDOS = [dato('g', '16777216'), dato('u', '1')];

const sumarEnOtroOrden: EscenarioDeFlotante = {
  id: 'sumar-en-otro-orden',
  titulo: 'Sumar en otro orden',
  invitacion:
    'Un número grande y cuatro unos, en `float`. En `s` se suman empezando por el grande y en `z`, empezando por los unos. Al lado, el orden de `s` con la corrección de Kahan, que guarda en `c` lo que se va perdiendo.',
  configuracion: {
    ...EN_FLOAT,
    porDentro: false,
    datos: SUMANDOS,
    lineas: programa(
      's = g + u',
      's = s + u',
      's = s + u',
      's = s + u',
      'z = u + u',
      'z = z + u',
      'z = z + u',
      'z = z + g',
    ),
  },
  comparar: {
    rotulos: ['En dos órdenes', 'Con la corrección de Kahan'],
    configuracion: {
      ...EN_FLOAT,
      porDentro: false,
      datos: [...SUMANDOS, dato('0')],
      lineas: programa(
        's = g',
        'c = 0',
        ...Array.from({ length: 4 }, () => [
          'y = u - c',
          't = s + y',
          'd = t - s',
          'c = d - y',
          's = t',
        ]).flat(),
      ),
    },
  },
  horizonte: 22,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Qué sumas llegan al resultado exacto, 16\u202F777\u202F220?',
    opciones: [
      'Todas: en una suma el orden da igual',
      'Solo la de Kahan',
      'La que empieza por los unos y la de Kahan',
      'Ninguna: ese número no existe en `float`',
    ],
    segun: 'las-dos-historias',
    correcta: ([ordenes, kahan]) => {
      const acierta = ({ estado }: typeof ordenes, nombre: string): boolean =>
        mismoValor(valor(estado, nombre), variable(estado, nombre)?.exacto ?? null);
      const [s, z, k] = [acierta(ordenes, 's'), acierta(ordenes, 'z'), acierta(kahan, 's')];
      return laQueSeCumple(s && z && k, !s && !z && k, !s && z && k, !s && !z && !k);
    },
    explicacion: ([{ estado: ordenes }, { estado: kahan }]) =>
      `Empezando por el grande, cada 1 cae en medio de un hueco de 2 y se pierde: al final hay ${escrito(ordenes, 's')}. Empezando por los unos, llegan juntos y suman 4 de golpe, que sí cabe: ${escrito(ordenes, 'z')}. Kahan suma en el orden malo, pero mira qué se ha perdido y lo añade al siguiente, y llega a ${escrito(kahan, 's')}.`,
  },
};

const CONTADOR = {
  modo: 'al-par',
  subnormales: true,
  porDentro: false,
  datos: [dato('x', '0'), dato('1')],
} as const;
const VEINTE = programa(...Array.from({ length: 20 }, () => 'x = x + 1'));

const elContadorQueSePara: EscenarioDeFlotante = {
  id: 'el-contador-que-se-para',
  titulo: 'El contador que se para',
  invitacion:
    'Un contador empieza en 0 y se le suma 1 veinte veces, con un formato de 8 bits. Al lado, con uno de 16. El de 8 bits tiene números hasta 240.',
  configuracion: { ...CONTADOR, formato: 'ocho-bits', lineas: VEINTE },
  comparar: {
    rotulos: ['Con 8 bits', 'Con 16 bits'],
    configuracion: { ...CONTADOR, formato: 'binary16', lineas: VEINTE },
  },
  horizonte: 20,
  fotogramas: [0, 16, 17, 20],
  prediccion: {
    pregunta: '¿Hasta dónde llega el contador de 8 bits?',
    opciones: [
      'Hasta 20, porque caben números hasta 240',
      'Hasta 16, y ahí se queda',
      'Da la vuelta y vuelve a empezar',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const x = valor(estado, 'x');
      return laQueSeCumple(
        mismoValor(x, { num: 20n, den: 1n }),
        mismoValor(x, { num: 16n, den: 1n }),
        x !== null && x.num < 16n,
      );
    },
    explicacion: ([{ estado }]) =>
      `Con cuatro cifras binarias se pueden escribir todos los enteros hasta el 15, y también el 16, que es una potencia de dos. Desde ahí van de dos en dos, y 16 + 1 vuelve a redondearse a ${escrito(estado, 'x')}. Un bucle que espere a que pase de 16 no termina nunca. Con \`float\` ocurre lo mismo al llegar a 16\u202F777\u202F216.`,
  },
};

const todosLosDeOchoBits: EscenarioDeFlotante = {
  id: 'todos-los-de-ocho-bits',
  titulo: 'Todos los números de 8 bits',
  invitacion:
    'Con 8 bits solo hay 256 patrones, así que se pueden ver todos. Se recorren uno a uno sumando 1 al patrón. El mayor número es el 240. Mira cómo se separan las marcas de la regla.',
  configuracion: {
    formato: 'ocho-bits',
    modo: 'al-par',
    subnormales: true,
    porDentro: true,
    datos: [dato('x', '0x00')],
    lineas: [{ clase: 'siguiente', en: 'x', veces: 255 }],
  },
  horizonte: 255,
  fotogramas: [0, 56, 119, 255],
  prediccion: {
    pregunta: '¿Cuántos enteros de 0 a 240 se pueden guardar?',
    opciones: ['Los 241', '48', '17, del 0 al 16'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const cuantos = enterosVistos(formatoDe(estado), recorrido(estado) ?? 0n);
      return laQueSeCumple(cuantos === 241, cuantos === 48, cuantos === 17);
    },
    explicacion: ([{ estado }]) => {
      const cuentas = censoHasta(formatoDe(estado), recorrido(estado) ?? 0n);
      return `Hay ${enterosVistos(formatoDe(estado), recorrido(estado) ?? 0n)}. Hasta el 16 están todos: los que tienen hasta cuatro cifras binarias, y el 16, que es una potencia de dos. De ahí al 32 van de dos en dos, luego de cuatro en cuatro, y los últimos, de dieciséis en dieciséis. En cada ventana hay los mismos números, ${cuentas['de-uno-a-dos']}, y por eso se separan. Hacia el cero hay muchas ventanas pequeñas: entre 0 y 1 hay ${cuentas['entre-cero-y-uno']} números, casi tantos como los ${cuentas['de-uno-a-dos'] + cuentas['desde-dos']} que van del 1 al 240.`;
    },
  },
};

const libre: EscenarioDeFlotante = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Escribe dos números, elige la operación y cambia bits, redondeo y subnormales. Prueba con `1/3`, con `0x7f7fffff`, que es el mayor, o con `NaN`.',
  configuracion: {
    ...EN_FLOAT,
    datos: [dato('a', '0.7'), dato('b', '0.1'), dato('c', '0.8')],
    lineas: SUMA,
  },
  horizonte: 400,
  fotogramas: [0, 7],
};

export const escenariosDeFlotante: readonly [EscenarioDeFlotante, ...EscenarioDeFlotante[]] = [
  unDecimo,
  elHueco,
  cercaDelCero,
  laRestaQueDaCero,
  sinResultado,
  restarCasiIguales,
  sumarEnOtroOrden,
  elContadorQueSePara,
  todosLosDeOchoBits,
  libre,
];
