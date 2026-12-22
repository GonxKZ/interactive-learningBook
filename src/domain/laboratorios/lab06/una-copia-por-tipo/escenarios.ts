/** Las escenas de la mesa. Las respuestas y las cifras de las explicaciones salen de lo que hace el motor. */
import type { Escenario } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { contar } from '../comun/frases.ts';
import { cajasPorLlamada, METODO_DE_JAVA } from './copias.ts';
import { copiasDe, copiasEnlazadas, sumarBytes } from './estado.ts';
import type { Estado } from './estado.ts';
import type { Accion } from './sucesos.ts';
import { TIPOS } from './tipos.ts';
import type { Configuracion, Tipo, Uso } from './tipos.ts';

export type EscenarioDeCopias = Escenario<Configuracion, Estado, Accion>;

const enUnArchivo = (...tipos: readonly Tipo[]): readonly Uso[] =>
  tipos.map((tipo) => ({ archivo: 1, tipo }));

const tresTiposTresCopias: EscenarioDeCopias = {
  id: 'tres-tipos-tres-copias',
  titulo: 'Tres tipos, tres copias',
  invitacion:
    'Una función genérica, `maximo`, y cinco llamadas con tres tipos distintos. Mira qué escribe cada compilador al llegar a cada una.',
  configuracion: {
    compiladores: ['cpp', 'rust', 'java'],
    usos: enUnArchivo('int', 'double', 'int', 'texto', 'double'),
  },
  horizonte: 6,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta: '¿Cuántas funciones `maximo` compiladas habrá en C++ y cuántas en Java?',
    opciones: ['Cinco y cinco', 'Tres y tres', 'Tres y una', 'Una y una'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const enCpp = copiasEnlazadas(estado, 'cpp').length;
      const deJava = estado.configuracion.compiladores.includes('java') ? 1 : 0;
      return enCpp === 5 ? 0 : enCpp === 3 ? (deJava === 1 ? 2 : 1) : 3;
    },
    explicacion: ([{ estado }]) => {
      const { usos } = estado.configuracion;
      const cajas = usos.reduce((suma, { tipo }) => suma + cajasPorLlamada(tipo), 0);
      const [cpp, rust] = [copiasEnlazadas(estado, 'cpp'), copiasEnlazadas(estado, 'rust')];
      const deTexto = cpp.find(({ tipo }) => tipo === 'texto')?.copia.bytes ?? 0;
      return `C++ y Rust hacen una por tipo, y da igual cuántas veces se use cada uno: ${contar(cpp.length, 'copia', 'copias')} y ${rust.length}. En C++ suman ${escribirNumero(sumarBytes(cpp))} bytes, casi todos de la copia de los textos, que ocupa ${deTexto}. Java tiene un método de ${METODO_DE_JAVA.bytes} bytes y no necesita más. A cambio, estas cinco llamadas usan ${cajas} cajas y hacen ${usos.length} comprobaciones cada vez que se ejecutan, y comparar es llamar a \`compareTo\`, donde las copias de los números tienen una sola instrucción.`;
    },
  },
};

const unaCopiaPorArgumento: EscenarioDeCopias = {
  id: 'una-copia-por-argumento',
  titulo: 'Cuatro archivos y una función',
  invitacion:
    'Cuatro archivos llaman a `maximo` con dos `int`. C++ los compila de uno en uno, sin mirar los demás. Cuenta las copias antes y después de juntarlos.',
  configuracion: {
    compiladores: ['cpp', 'java'],
    usos: [1, 2, 3, 4].map((archivo) => ({ archivo, tipo: 'int' })),
  },
  horizonte: 5,
  fotogramas: [0, 2, 4, 5],
  prediccion: {
    pregunta:
      '¿Cuántas copias de `maximo<int>` hay en los archivos compilados de C++, y cuántas en el programa?',
    opciones: ['Cuatro, y siguen siendo cuatro', 'Cuatro, y queda una', 'Una, y es la que queda'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [antes, despues] = [copiasDe(estado, 'cpp').length, copiasEnlazadas(estado, 'cpp').length];
      return antes === 1 ? 2 : despues === 1 ? 1 : 0;
    },
    explicacion: ([{ estado }]) => {
      const [antes, despues] = [copiasDe(estado, 'cpp'), copiasEnlazadas(estado, 'cpp')];
      const simbolo = despues[0]?.copia.simbolo ?? '';
      return `Cada archivo se compila solo y escribe su propia copia, así que hay ${antes.length}. Todas se llaman \`${simbolo}\` y van marcadas como repetibles. Al hacer el programa, el enlazador se queda con ${despues.length === 1 ? 'una' : String(despues.length)} y tira las demás. El espacio se recupera; el tiempo de compilar lo mismo ${antes.length} veces, no. Para ahorrárselo existe \`extern template\`. En Java el método está en su clase y nadie lo copia.`;
    },
  },
};

const cadaTipoCuesta: EscenarioDeCopias = {
  id: 'cada-tipo-cuesta',
  titulo: 'Lo que cuesta un tipo más',
  invitacion:
    'Siete llamadas a `maximo`. En la primera historia son todas con `int`; en la segunda, cada una con un tipo distinto. Compara los bytes de código.',
  configuracion: {
    compiladores: ['cpp', 'rust', 'java'],
    usos: enUnArchivo(...TIPOS.map((): Tipo => 'int')),
  },
  comparar: {
    rotulos: ['Siete veces `int`', 'Siete tipos'],
    configuracion: { compiladores: ['cpp', 'rust', 'java'], usos: enUnArchivo(...TIPOS) },
  },
  horizonte: 8,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿En qué lenguajes crece el código de `maximo` al pasar de un tipo a siete?',
    opciones: ['En los tres', 'En C++ y en Rust', 'Solo en Java', 'En ninguno: las llamadas son las mismas'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: uno }, { estado: siete }]) => {
      const crece = (compilador: 'cpp' | 'rust'): boolean =>
        copiasDe(siete, compilador).length > copiasDe(uno, compilador).length;
      return crece('cpp') && crece('rust') ? 1 : 3;
    },
    explicacion: ([{ estado: uno }, { estado: siete }]) => {
      const de = (estado: Estado, compilador: 'cpp' | 'rust'): string =>
        escribirNumero(sumarBytes(copiasEnlazadas(estado, compilador)));
      const cajas = (estado: Estado): number =>
        estado.configuracion.usos.reduce((suma, { tipo }) => suma + cajasPorLlamada(tipo), 0);
      return `C++ pasa de ${de(uno, 'cpp')} bytes a ${de(siete, 'cpp')} y Rust, de ${de(uno, 'rust')} a ${de(siete, 'rust')}. Con una función tan corta se nota poco; con una grande y muchos tipos, el programa engorda y el código puede dejar de caber en la caché de instrucciones. Java se queda en ${METODO_DE_JAVA.bytes} bytes en las dos historias, y paga en otro sitio: ${cajas(uno)} cajas con siete \`int\` y ${cajas(siete)} con los siete tipos, porque el texto no necesita ninguna.`;
    },
  },
};

const libre: EscenarioDeCopias = {
  id: 'libre',
  titulo: 'Mesa libre',
  invitacion:
    'Escribe llamadas a `maximo` con el tipo que quieras, en el archivo que quieras, y vuelve a juntar el programa.',
  configuracion: {
    compiladores: ['cpp', 'rust', 'java'],
    usos: [
      { archivo: 1, tipo: 'int' },
      { archivo: 1, tipo: 'long' },
      { archivo: 2, tipo: 'int' },
    ],
  },
  horizonte: 12,
  fotogramas: [0, 3, 4],
};

export const escenarios: readonly [EscenarioDeCopias, ...EscenarioDeCopias[]] = [
  tresTiposTresCopias,
  unaCopiaPorArgumento,
  cadaTipoCuesta,
  libre,
];
