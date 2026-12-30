/** La ficha y las escenas de la mesa `bytes`. */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { laQueSeCumple } from '../comun/apuestas.ts';
import type { AccionDeBytes, ConfiguracionDeBytes, EstadoDeBytes, Linea, Orden } from './estado.ts';
import { estaDefinido } from './norma.ts';
import { variableDe } from './programa.ts';
import { byteEscrito, patronDeVariable } from './textos.ts';
import { valorEscrito, type Tipo } from './tipos.ts';

export const fichaDeBytes: FichaDeMesa = {
  id: 'lab01/bytes',
  titulo: 'Quién va primero en la memoria',
  resumen:
    'Una tira de 16 bytes numerados. Un programa guarda números de varios bytes y los lee con otros tipos, en una máquina que empieza por el byte menos importante y en otra que empieza por el más importante.',
  representa: [
    'A qué dirección va cada byte de un entero o de un número de coma flotante en las máquinas little-endian y big-endian.',
    'Lo que hacen `htons`, `htonl` y `htobe64`, que dan la vuelta a los bytes en una máquina little-endian y no hacen nada en una big-endian.',
    'Leer con `memcpy`, con un puntero de otro tipo o juntando los bytes a mano.',
    'Lo que dice C23 de cada acceso, por la alineación y por el tipo con el que se escribieron los bytes. Está comparado con UBSan y con TypeSanitizer, menos lo que se copia de una variable de caracteres, que TypeSanitizer no vigila.',
  ],
  omite: [
    'Que el procesador mueve todos los bytes de un número a la vez. Aquí van de uno en uno para ver a dónde va cada uno.',
    'La dirección es inventada, aunque es múltiplo de 16, como las que da `calloc` en x86-64 con Linux.',
    'Lo que cuesta leer en una dirección que no es múltiplo del tamaño, que depende de cada procesador.',
    'Los órdenes que mezclaban los dos, como el de la PDP-11.',
    'Qué tipo tiene un número después de escribir bytes sueltos encima con un puntero de caracteres. La norma no lo aclara, y la mesa conserva el que tenía.',
  ],
  fuentes: [
    { recurso: 'cohen-1980-ien137-holy-wars', lugar: 'el texto entero' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§1.3.1 y §4.1.1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.3 ¶7 y §6.5.1 ¶6 y ¶7' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'figura 3.1' },
  ],
};

export type EscenarioDeBytes = Escenario<ConfiguracionDeBytes, EstadoDeBytes, AccionDeBytes>;

const DIRECCION = 0x1000;

const programa = (orden: Orden, ...lineas: readonly Linea[]): ConfiguracionDeBytes => ({
  direccion: DIRECCION,
  orden,
  lineas,
  mirando: 0,
});

const declara = (nombre: string, tipo: Tipo, texto: string): Linea => ({
  clase: 'declara',
  nombre,
  tipo,
  texto,
});
const copia = (en: number, ...bytes: readonly number[]): Linea => ({ clase: 'copia', en, bytes });
const guarda = (nombre: string, en: number): Linea => ({ clase: 'guarda', nombre, en, como: 'memcpy' });

const patronDe = (estado: EstadoDeBytes, nombre: string): bigint | null =>
  variableDe(estado, nombre)?.patron ?? null;
const enBits = (estado: EstadoDeBytes, nombre: string): string => {
  const variable = variableDe(estado, nombre);
  return variable === undefined ? 'nada' : patronDeVariable(variable);
};
const vale = (estado: EstadoDeBytes, nombre: string): string => {
  const variable = variableDe(estado, nombre);
  return variable === undefined ? 'nada' : valorEscrito(variable.tipo, variable.patron);
};
const byte = ({ memoria }: EstadoDeBytes, en: number): number => memoria[en]?.valor ?? 0;
const tira = (estado: EstadoDeBytes, cuantos: number): string =>
  Array.from({ length: cuantos }, (_, en) => byteEscrito(byte(estado, en))).join(', ');
/** Si C define todo lo que ha hecho el programa. */
const todoDefinido = ({ reglas }: EstadoDeBytes): boolean =>
  reglas.every((regla) => regla === null || estaDefinido(regla));

/* Las escenas ------------------------------------------------------------------------------------- */

const UN_NUMERO = [declara('x', 'uint32_t', '0x01234567'), guarda('x', 0)];

const elMenosImportantePrimero: EscenarioDeBytes = {
  id: 'el-menos-importante-primero',
  titulo: 'El menos importante, primero',
  invitacion:
    'El número `0x01234567` ocupa cuatro bytes y hay que ponerlos en cuatro direcciones seguidas. A un lado lo hace una máquina little-endian, como tu ordenador si es x86-64, y al otro una big-endian.',
  configuracion: programa('little', ...UN_NUMERO),
  comparar: { rotulos: ['Little-endian', 'Big-endian'], configuracion: programa('big', ...UN_NUMERO) },
  horizonte: 5,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Qué byte queda en la primera dirección, `0x1000`?',
    opciones: [
      '`0x01` en las dos, porque un número se escribe de izquierda a derecha',
      '`0x67` en la little-endian y `0x01` en la big-endian',
      '`0x76` en la little-endian y `0x01` en la big-endian',
    ],
    segun: 'las-dos-historias',
    correcta: ([little, big]) => {
      const [a, b] = [byte(little.estado, 0), byte(big.estado, 0)];
      return laQueSeCumple(a === 0x01 && b === 0x01, a === 0x67 && b === 0x01, a === 0x76 && b === 0x01);
    },
    explicacion: ([{ estado: little }, { estado: big }]) =>
      `La máquina little-endian empieza por el byte que menos pesa y deja ${tira(little, 4)}. La big-endian empieza por el que más pesa y deja ${tira(big, 4)}. Lo que cambia de sitio son los bytes enteros. Las dos cifras de cada uno siguen igual, y por eso no sale \`0x76\`. El número es el mismo en las dos: mientras lo lea la máquina que lo escribió, no se nota nada.`,
  },
};

const PUERTO = declara('puerto', 'uint16_t', '80');
const RECIBIR: Linea = { clase: 'lee', nombre: 'recibido', tipo: 'uint16_t', en: 2, como: 'primero-el-mas' };

const elPaqueteQueLlegoAlReves: EscenarioDeBytes = {
  id: 'el-paquete-que-llego-al-reves',
  titulo: 'El paquete que llegó al revés',
  invitacion:
    'Un programa pone el puerto 80 en los bytes 2 y 3 de un paquete, que es donde TCP lleva el puerto de destino. En la primera historia se ha olvidado de `htons`. Quien lo recibe lee como manda la red: el byte más importante, primero.',
  configuracion: programa('little', PUERTO, guarda('puerto', 2), RECIBIR),
  comparar: {
    rotulos: ['Sin htons', 'Con htons'],
    configuracion: programa(
      'little',
      PUERTO,
      { clase: 'a-red', nombre: 'puerto' },
      guarda('puerto', 2),
      RECIBIR,
    ),
  },
  horizonte: 6,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta: '¿A qué puerto llega cada paquete?',
    opciones: [
      'Al 80 los dos',
      'Al 20\u202F480 el primero y al 80 el segundo',
      'Al 8 el primero y al 80 el segundo',
    ],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => {
      const [a, b] = [patronDe(sin.estado, 'recibido'), patronDe(con.estado, 'recibido')];
      return laQueSeCumple(a === 80n && b === 80n, a === 20_480n && b === 80n, a === 8n && b === 80n);
    },
    explicacion: ([{ estado: sin }, { estado: con }]) =>
      `80 es \`0x0050\`. Sin \`htons\`, la máquina little-endian pone delante el \`0x50\`, y quien recibe lee ${enBits(sin, 'recibido')}, que es ${vale(sin, 'recibido')}. Con \`htons\` los bytes ya van en el orden de la red y llega ${vale(con, 'recibido')}. Ejecuta la primera historia en una máquina big-endian: sin \`htons\` también llega bien, y el error no se ve hasta que se cambia de máquina.`,
  },
};

const LARGO_DEL_MENSAJE = copia(0, 0x00, 0x00, 0x01, 0xbb);
const DE_LAS_DOS_MANERAS: readonly Linea[] = [
  LARGO_DEL_MENSAJE,
  { clase: 'lee', nombre: 'copiado', tipo: 'uint32_t', en: 0, como: 'memcpy' },
  { clase: 'lee', nombre: 'armado', tipo: 'uint32_t', en: 0, como: 'primero-el-mas' },
];

const sinMirarLaMaquina: EscenarioDeBytes = {
  id: 'sin-mirar-la-maquina',
  titulo: 'Leer sin mirar qué máquina es',
  invitacion:
    'Ha llegado un número de cuatro bytes en el orden de la red: `00 00 01 bb`, que es 443. El programa lo lee de dos maneras, copiando los bytes en `copiado` y juntando cada byte en su sitio en `armado`. Es el mismo programa en las dos máquinas.',
  configuracion: programa('little', ...DE_LAS_DOS_MANERAS),
  comparar: {
    rotulos: ['Little-endian', 'Big-endian'],
    configuracion: programa('big', ...DE_LAS_DOS_MANERAS),
  },
  horizonte: 12,
  fotogramas: [0, 4, 8, 12],
  prediccion: {
    pregunta: '¿Qué variable vale 443 en las dos máquinas?',
    opciones: ['Las dos', 'Solo `copiado`', 'Solo `armado`', 'Ninguna'],
    segun: 'las-dos-historias',
    correcta: ([little, big]) => {
      const bien = (nombre: string): boolean =>
        [little, big].every(({ estado }) => patronDe(estado, nombre) === 443n);
      const [copiado, armado] = [bien('copiado'), bien('armado')];
      return laQueSeCumple(copiado && armado, copiado && !armado, !copiado && armado, !copiado && !armado);
    },
    explicacion: ([{ estado: little }, { estado: big }]) =>
      `Copiar los bytes deja que el orden lo ponga la máquina: \`copiado\` vale ${vale(little, 'copiado')} en la little-endian y ${vale(big, 'copiado')} en la big-endian. La cuenta con desplazamientos dice por escrito qué byte pesa más, y vale ${vale(little, 'armado')} en las dos. Escrita así, no hace falta saber en qué máquina se ejecuta.`,
  },
};

const HOLA = copia(0, 0x48, 0x4f, 0x4c, 0x41);
const leerHola = (como: 'memcpy' | 'puntero'): ConfiguracionDeBytes =>
  programa(
    'little',
    HOLA,
    { clase: 'lee', nombre: 'n', tipo: 'uint32_t', en: 0, como },
    { clase: 'lee', nombre: 'f', tipo: 'float', en: 0, como },
  );

const leerConOtrosOjos: EscenarioDeBytes = {
  id: 'leer-con-otros-ojos',
  titulo: 'Leer con otros ojos',
  invitacion:
    'En la tira se copia el texto «HOLA», y luego se leen esos cuatro bytes como un entero y como un `float`. A un lado se copian a otra variable. Al otro se miran a través de un puntero de otro tipo.',
  configuracion: leerHola('memcpy'),
  comparar: { rotulos: ['Con memcpy', 'Con punteros'], configuracion: leerHola('puntero') },
  horizonte: 12,
  fotogramas: [0, 4, 8, 12],
  prediccion: {
    pregunta: '¿En cuál de los dos programas te puedes fiar de los números que salen?',
    opciones: [
      'En ninguno: un texto no se puede leer como un número',
      'En el de `memcpy`',
      'En los dos: leen los mismos bytes',
    ],
    segun: 'las-dos-historias',
    correcta: ([copiando, mirando]) => {
      const [a, b] = [todoDefinido(copiando.estado), todoDefinido(mirando.estado)];
      return laQueSeCumple(!a && !b, a && !b, a && b);
    },
    explicacion: ([{ estado }]) =>
      `Los bytes no saben que son un texto. Leídos como entero valen ${vale(estado, 'n')} y como \`float\`, ${vale(estado, 'f')}. Con \`memcpy\` C lo define, y el número solo depende del orden de la máquina. Con el puntero no lo define, y el compilador se aprovecha: da por hecho que un \`uint32_t *\` y un \`float *\` apuntan a sitios distintos. Si una función guarda un 1 con el primero y un 0 con el segundo en la misma dirección, y vuelve a leer con el primero, GCC 15.2 y Clang 21 con \`-O2\` devuelven 1, aunque en la memoria hay un 0.`,
  },
};

const DESPLAZADO = [declara('x', 'uint32_t', '0x11223344'), guarda('x', 1)];
const leerEnElUno = (como: 'memcpy' | 'puntero'): ConfiguracionDeBytes =>
  programa('little', ...DESPLAZADO, { clase: 'lee', nombre: 'y', tipo: 'uint32_t', en: 1, como });

const unaDireccionImpar: EscenarioDeBytes = {
  id: 'una-direccion-impar',
  titulo: 'Un número en una dirección impar',
  invitacion:
    'Un `uint32_t` se guarda a partir de `0x1001`, como pasa al juntar datos sin dejar huecos entre ellos. Después se lee desde ahí, con un puntero a un lado y con `memcpy` al otro.',
  configuracion: leerEnElUno('puntero'),
  comparar: { rotulos: ['Con un puntero', 'Con memcpy'], configuracion: leerEnElUno('memcpy') },
  horizonte: 9,
  fotogramas: [0, 5, 9],
  prediccion: {
    pregunta: '¿Qué lectura está bien escrita?',
    opciones: [
      'Las dos: x86-64 lee en cualquier dirección',
      'Solo la de `memcpy`, aunque las dos den el mismo número',
      'Ninguna: el número tenía que haberse guardado en un múltiplo de 4',
    ],
    segun: 'las-dos-historias',
    correcta: ([mirando, copiando]) => {
      const [a, b] = [todoDefinido(mirando.estado), todoDefinido(copiando.estado)];
      const iguales = patronDe(mirando.estado, 'y') === patronDe(copiando.estado, 'y');
      return laQueSeCumple(a && b, !a && b && iguales, !a && !b);
    },
    explicacion: ([{ estado: mirando }, { estado: copiando }]) =>
      `En x86-64 las dos dan ${enBits(mirando, 'y')} y ${enBits(copiando, 'y')}. Pero C pide que un puntero a \`uint32_t\` apunte a un múltiplo de 4, y si no lo hace es comportamiento indefinido: hay procesadores que paran el programa, y el compilador puede usar instrucciones que exigen esa alineación. \`memcpy\` no pide nada. Por eso los compiladores dejan huecos dentro de los \`struct\`.`,
  },
};

const libre: EscenarioDeBytes = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Cambia el número, el tipo, el sitio y la máquina, o toca un byte de la tira y cambia sus bits. Abajo se ven a la vez todas las lecturas de los mismos bytes.',
  configuracion: programa('little', declara('x', 'float', '1'), guarda('x', 0), {
    clase: 'lee',
    nombre: 'y',
    tipo: 'uint32_t',
    en: 0,
    como: 'memcpy',
  }),
  horizonte: 400,
  fotogramas: [0, 9],
};

export const escenariosDeBytes: readonly [EscenarioDeBytes, ...EscenarioDeBytes[]] = [
  elMenosImportantePrimero,
  elPaqueteQueLlegoAlReves,
  sinMirarLaMaquina,
  leerConOtrosOjos,
  unaDireccionImpar,
  libre,
];
