/** Las escenas de la mesa `struct`. Ninguna cifra de las explicaciones está escrita a mano. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import { cantidad, numero, tamano } from '../comun/textos.ts';
import type { AccionDeStruct, ConfiguracionDeStruct, EstadoDeStruct } from './motor.ts';
import { LINEA_DE_CACHE, UN_MILLON, crucesDeLinea } from './optimizar.ts';
import { rellenoFinal } from './piezas.ts';

type EscenaDeStruct = Escenario<ConfiguracionDeStruct, EstadoDeStruct, AccionDeStruct>;

const m = (nombre: string, tipo: string, resto: Partial<Miembro> = {}): Miembro => ({
  nombre,
  tipo,
  ...resto,
});
const struct = (nombre: string, miembros: readonly Miembro[], resto: Partial<Agregado> = {}): Agregado => ({
  nombre,
  clase: 'struct',
  miembros,
  ...resto,
});
const enC = (
  agregado: Agregado,
  elementosEnArray: number,
  tipos: readonly Agregado[] = [],
): ConfiguracionDeStruct => ({
  lenguaje: 'c',
  tipos,
  agregado,
  elementosEnArray,
  bytesPorLinea: LINEA_DE_CACHE,
});

const bytes = ({ estado }: Final<EstadoDeStruct>): number => estado.disposicion?.bytes ?? -1;
const alineacion = ({ estado }: Final<EstadoDeStruct>): number => estado.disposicion?.alineacion ?? -1;
/** Lo que suman los datos, sin contar el relleno, en bytes. */
const datos = ({ estado }: Final<EstadoDeStruct>): number =>
  estado.parcial.colocados.reduce((suma, { bits }) => suma + bits, 0) / 8;

const puesto = ({ estado }: Final<EstadoDeStruct>, miembro: string): { desde: number; antes: number } =>
  estado.parcial.colocados.find(({ componente }) => componente === miembro) ?? { desde: -8, antes: -8 };
/** Byte en el que empieza un miembro. */
const byteDe = (final: Final<EstadoDeStruct>, miembro: string): number => puesto(final, miembro).desde / 8;
const bitsDelante = (final: Final<EstadoDeStruct>, miembro: string): number => {
  const { desde, antes } = puesto(final, miembro);
  return desde - antes;
};
/** Bytes de relleno que hay justo delante de un miembro. */
const huecoDe = (final: Final<EstadoDeStruct>, miembro: string): number => bitsDelante(final, miembro) / 8;
const enBytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');

/** De los `miembro` de todo el array, cuántos quedan partidos entre dos líneas de caché. */
const partidos = (final: Final<EstadoDeStruct>, miembro: string): number => {
  const suyo = final.estado.parcial.colocados.find(({ componente }) => componente === miembro);
  return suyo === undefined
    ? -1
    : crucesDeLinea(
        { desde: suyo.desde / 8, bytes: suyo.bits / 8, paso: bytes(final) },
        final.estado.elementosEnArray,
        final.estado.bytesPorLinea,
      );
};
const lineas = (final: Final<EstadoDeStruct>): number =>
  Math.ceil((bytes(final) * final.estado.elementosEnArray) / final.estado.bytesPorLinea);

const DESORDENADA = struct('Registro', [m('a', 'char'), m('b', 'double'), m('c', 'char')]);
const ORDENADA = struct('Registro', [m('b', 'double'), m('a', 'char'), m('c', 'char')]);

const MEDIDA = struct('Medida', [
  m('valida', 'bool'),
  m('latitud', 'double'),
  m('tipo', 'char'),
  m('longitud', 'double'),
  m('sensor', 'int'),
  m('estado', 'char'),
]);
const MEDIDA_ORDENADA = struct('Medida', [
  m('latitud', 'double'),
  m('longitud', 'double'),
  m('sensor', 'int'),
  m('valida', 'bool'),
  m('tipo', 'char'),
  m('estado', 'char'),
]);

const CABECERA = struct('Cabecera', [
  m('largo', 'unsigned', { bits: 30 }),
  m('clase', 'unsigned', { bits: 4 }),
  m('urgente', 'unsigned char', { bits: 2 }),
  m('sin_nombre_1', 'unsigned', { bits: 0, anonimo: true }),
  m('fin', 'char'),
]);

const MUESTRA = struct('Muestra', [m('canal', 'char'), m('valor', 'double'), m('instante', 'int')]);

const DATO: Agregado = {
  nombre: 'Dato',
  clase: 'union',
  miembros: [m('letra', 'char'), m('real', 'double'), m('trio', 'int', { cuantos: 3 })],
};

const PUNTO = struct('Punto', [m('x', 'double'), m('color', 'char')]);
const VERTICE = struct('Vertice', [m('punto', 'Punto'), m('marca', 'char')]);
const VERTICE_PLANO = struct('Vertice', [m('x', 'double'), m('color', 'char'), m('marca', 'char')]);

const ETIQUETA = struct('Etiqueta', []);
const CAJA = struct('Caja', [m('etiqueta', 'Etiqueta'), m('valor', 'int')]);
const CAJA_SOLAPADA = struct('Caja', [m('etiqueta', 'Etiqueta', { solapable: true }), m('valor', 'int')]);

const PAQUETE = struct('Paquete', [
  m('clase', 'char'),
  m('largo', 'unsigned short'),
  m('carga', 'double', { flexible: true }),
]);

export const escenariosDeStruct: readonly [EscenaDeStruct, ...EscenaDeStruct[]] = [
  {
    id: 'los-huecos',
    titulo: 'Diez bytes de datos',
    invitacion: 'Coloca los tres miembros uno a uno y mira qué byte le toca a cada uno.',
    configuracion: enC(DESORDENADA, 8),
    horizonte: 4,
    fotogramas: [1, 2, 3, 4],
    prediccion: {
      pregunta: '¿Cuánto ocupan en x86-64 un `char`, un `double` y otro `char`, en ese orden?',
      opciones: ['10 bytes', '16 bytes', '24 bytes'],
      segun: 'esta-historia',
      correcta: ([final]) => [10, 16, 24].indexOf(bytes(final)),
      explicacion: ([final]) =>
        `Los datos suman ${enBytes(datos(final))} y la struct ocupa ${numero(bytes(final))}. El \`double\` solo puede empezar en un múltiplo de 8, así que delante quedan ${enBytes(huecoDe(final, 'b'))} vacíos. Y detrás de \`c\` hay otros ${numero(rellenoFinal(final.estado) / 8)}, para que en un array el siguiente \`double\` también caiga en un múltiplo de 8. Para quedarse en 16, los dos \`char\` tendrían que ir juntos.`,
    },
  },
  {
    id: 'mayor-a-menor',
    titulo: 'Los mismos miembros en otro orden',
    invitacion:
      'Las dos structs guardan lo mismo. Coloca las dos a la vez y busca adónde han ido a parar los huecos.',
    configuracion: enC(DESORDENADA, 8),
    comparar: {
      rotulos: ['`char`, `double`, `char`', '`double`, `char`, `char`'],
      configuracion: enC(ORDENADA, 8),
    },
    horizonte: 4,
    fotogramas: [2, 4],
    prediccion: {
      pregunta: '¿Cuánto se ahorra en cada struct al poner el `double` el primero?',
      opciones: ['Nada: los datos son los mismos', '8 bytes', '14 bytes, todo el relleno'],
      segun: 'las-dos-historias',
      correcta: ([antes, despues]) => [0, 8, 14].indexOf(bytes(antes) - bytes(despues)),
      explicacion: ([antes, despues]) =>
        `Baja de ${numero(bytes(antes))} a ${enBytes(bytes(despues))}. Los dos \`char\` caben juntos detrás del \`double\` y desaparece el hueco de en medio. Al final siguen haciendo falta ${enBytes(rellenoFinal(despues.estado) / 8)} de relleno: el tamaño tiene que ser múltiplo de ${numero(alineacion(despues))} con cualquier orden, y por eso no se puede ahorrar todo.`,
    },
  },
  {
    id: 'un-millon-de-estas',
    titulo: 'Un millón de medidas',
    invitacion:
      'Los dos arrays guardan las mismas medidas. Fíjate en cuántas caben en cada línea de caché y en cuántas quedan partidas entre dos.',
    configuracion: enC(MEDIDA, UN_MILLON),
    comparar: {
      rotulos: ['Según se fueron ocurriendo', 'De mayor a menor'],
      configuracion: enC(MEDIDA_ORDENADA, UN_MILLON),
    },
    horizonte: 7,
    fotogramas: [6, 7],
    prediccion: {
      pregunta: '¿Cuánta memoria menos ocupa el millón de medidas con los miembros ordenados?',
      opciones: ['Unos pocos kilobytes', 'Alrededor de un 10 % menos', 'Un 40 % menos'],
      segun: 'las-dos-historias',
      correcta: ([antes, despues]) => {
        const ahorro = 1 - bytes(despues) / bytes(antes);
        if (ahorro < 0.01) return 0;
        return ahorro < 0.2 ? 1 : 2;
      },
      explicacion: ([antes, despues]) =>
        `Cada medida pasa de ${numero(bytes(antes))} a ${enBytes(bytes(despues))}, y entre todas se ahorran ${tamano((bytes(antes) - bytes(despues)) * UN_MILLON)}. Para recorrer el array el procesador trae ${numero(lineas(despues))} líneas de caché en vez de ${numero(lineas(antes))}.`,
    },
  },
  {
    id: 'bits-sueltos',
    titulo: 'Miembros más pequeños que un byte',
    invitacion:
      'Coloca los campos de bits y mira cuál no cabe donde le tocaba. El que no tiene nombre tampoco guarda nada, pero hace algo.',
    configuracion: enC(CABECERA, 4),
    horizonte: 6,
    fotogramas: [1, 2, 4, 6],
    prediccion: {
      pregunta: '¿Cuánto ocupa `Cabecera`, si sus campos suman 44 bits?',
      opciones: ['6 bytes, los justos', '8 bytes', '12 bytes'],
      segun: 'esta-historia',
      correcta: ([final]) => [6, 8, 12].indexOf(bytes(final)),
      explicacion: ([final]) =>
        `Ocupa ${enBytes(bytes(final))}. A \`clase\` le quedaban 2 bits en su \`unsigned\` y necesita 4, así que empieza en el bit ${numero(puesto(final, 'clase').desde)}. El campo de cero bits cierra esa unidad y manda \`fin\` al byte ${numero(byteDe(final, 'fin'))}, y el tamaño se redondea a un múltiplo de ${numero(alineacion(final))}. De los ${numero(8 * bytes(final) - 8 * datos(final))} bits vacíos, ${numero(bitsDelante(final, 'clase'))} se pierden porque \`clase\` no cabía, ${numero(bitsDelante(final, 'sin_nombre_1'))} los salta el campo de cero bits y ${numero(rellenoFinal(final.estado))} son el redondeo del final.`,
    },
  },
  {
    id: 'empaquetar-tiene-precio',
    titulo: 'Empaquetar tiene un precio',
    invitacion:
      'Con `packed` el compilador no deja ni un hueco. Mira en el array dónde han caído los `double`.',
    configuracion: enC(MUESTRA, 64),
    comparar: {
      rotulos: ['Como la deja el compilador', 'Con `packed`'],
      configuracion: enC({ ...MUESTRA, empaquetado: true }, 64),
    },
    horizonte: 4,
    fotogramas: [3, 4],
    prediccion: {
      pregunta: '¿Cuántos `double` del array empaquetado quedan partidos entre dos líneas de caché?',
      opciones: ['Ninguno', 'Más o menos uno de cada diez', 'La mitad'],
      segun: 'las-dos-historias',
      correcta: ([, junta]) => {
        const parte = partidos(junta, 'valor') / junta.estado.elementosEnArray;
        if (parte === 0) return 0;
        return parte < 0.25 ? 1 : 2;
      },
      explicacion: ([normal, junta]) =>
        `De ${numero(junta.estado.elementosEnArray)}, ${numero(partidos(junta, 'valor'))}; sin empaquetar, ${numero(partidos(normal, 'valor'))}. La struct baja de ${numero(bytes(normal))} a ${enBytes(bytes(junta))}, pero \`valor\` empieza en el byte ${numero(byteDe(junta, 'valor'))}, que no es múltiplo de 8. Para leer uno de los partidos hay que traer dos líneas. Un dato alineado a su tamaño nunca se parte, porque 64 es múltiplo de 8.`,
    },
  },
  {
    id: 'la-union',
    titulo: 'Tres miembros en el mismo sitio',
    invitacion: 'Coloca los tres y mira en qué byte empieza cada uno. Después, adivina de quién es el final.',
    configuracion: enC(DATO, 4),
    horizonte: 4,
    fotogramas: [1, 2, 3, 4],
    prediccion: {
      pregunta: '¿Cuánto ocupa una unión de un `char`, un `double` y un array de tres `int`?',
      opciones: ['12 bytes, como el array', '16 bytes', '21 bytes, los tres juntos'],
      segun: 'esta-historia',
      correcta: ([final]) => [12, 16, 21].indexOf(bytes(final)),
      explicacion: ([final]) => {
        const mayor = Math.max(...final.estado.parcial.colocados.map(({ bits }) => bits)) / 8;
        return `Ocupa ${enBytes(bytes(final))}. El tamaño lo pone el miembro mayor, que mide ${numero(mayor)}, y la alineación la pone el más exigente, el \`double\`, que pide ${numero(alineacion(final))}. Son dos miembros distintos, y por eso sale un número que no es el de ninguno.`;
      },
    },
  },
  {
    id: 'una-dentro-de-otra',
    titulo: 'Una struct dentro de otra',
    invitacion:
      'Al final de `Punto` sobran bytes, y `marca` solo necesita uno. Mira si el compilador lo aprovecha.',
    configuracion: enC(VERTICE, 8, [PUNTO]),
    comparar: {
      rotulos: ['Con `Punto` dentro', 'Con sus miembros sueltos'],
      configuracion: enC(VERTICE_PLANO, 8),
    },
    horizonte: 4,
    fotogramas: [1, 3],
    prediccion: {
      pregunta: '¿Cabe `marca` en el relleno que deja `Punto`?',
      opciones: ['Sí: esos bytes no son de nadie', 'No: `marca` va detrás de `Punto` entero'],
      segun: 'las-dos-historias',
      correcta: ([dentro, sueltos]) => (bytes(dentro) === bytes(sueltos) ? 0 : 1),
      explicacion: ([dentro, sueltos]) =>
        `\`marca\` va al byte ${numero(byteDe(dentro, 'marca'))} y la struct ocupa ${enBytes(bytes(dentro))}; con los miembros sueltos serían ${numero(bytes(sueltos))}. El relleno del final es de \`Punto\`: quien copie un \`Punto\` con una asignación o con \`memcpy\` puede escribir sus ${numero(byteDe(dentro, 'marca'))} bytes enteros, y se llevaría por delante lo que hubiera ahí.`,
    },
  },
  {
    id: 'miembro-flexible',
    titulo: 'Un array sin tamaño al final',
    invitacion:
      'Quien pide la memoria decide cuántos elementos tiene `carga`. Mira qué cuenta de él en el tamaño de la struct.',
    configuracion: enC(PAQUETE, 1),
    horizonte: 4,
    fotogramas: [2, 4],
    prediccion: {
      pregunta: '¿Cuánto añade `double carga[]` al tamaño de la struct?',
      opciones: ['Nada', '4 bytes de relleno', '8 bytes, los de un puntero'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        // Sin él, el tamaño sería lo que ocupan los otros dos redondeado a la alineación del mayor.
        const { antes } = puesto(final, 'carga');
        return [0, 4, 8].indexOf(bytes(final) - antes / 8);
      },
      explicacion: ([final]) =>
        `${enBytes(huecoDe(final, 'carga'))} de relleno. El array no ocupa nada, pero su primer \`double\` tiene que empezar en un múltiplo de ${numero(alineacion(final))}, y la struct llega justo hasta ahí: ${enBytes(bytes(final))}. No hay ningún puntero, porque los elementos van pegados detrás, en la misma petición a \`malloc\`.`,
    },
  },
  {
    id: 'base-vacia-y-solapables',
    titulo: 'Una clase sin datos',
    invitacion:
      '`Etiqueta` no tiene ningún miembro. Mira cuánto ocupa dentro de otra clase y qué cambia al decirle a C++ que no necesita una dirección propia.',
    configuracion: {
      lenguaje: 'c++',
      tipos: [ETIQUETA],
      agregado: CAJA,
      elementosEnArray: 8,
      bytesPorLinea: LINEA_DE_CACHE,
    },
    comparar: {
      rotulos: ['Un miembro corriente', 'Con `[[no_unique_address]]`'],
      configuracion: {
        lenguaje: 'c++',
        tipos: [ETIQUETA],
        agregado: CAJA_SOLAPADA,
        elementosEnArray: 8,
        bytesPorLinea: LINEA_DE_CACHE,
      },
    },
    horizonte: 3,
    fotogramas: [1, 3],
    prediccion: {
      pregunta: '¿Cuánto ocupa `Caja`, que tiene un miembro sin datos y un `int`?',
      opciones: [
        '4 bytes de las dos maneras',
        '8 bytes, o 4 con el atributo',
        '5 bytes, o 4 con el atributo',
      ],
      segun: 'las-dos-historias',
      correcta: ([corriente, solapada]) =>
        ['4 4', '8 4', '5 4'].indexOf(`${bytes(corriente)} ${bytes(solapada)}`),
      explicacion: ([corriente, solapada]) =>
        `La primera ocupa ${enBytes(bytes(corriente))}, porque un miembro corriente ocupa siempre al menos un byte y detrás de él van ${enBytes(huecoDe(corriente, 'valor'))} de relleno hasta el \`int\`. Con \`[[no_unique_address]]\`, \`etiqueta\` puede estar en el byte ${numero(byteDe(solapada, 'etiqueta'))}, el mismo en el que empieza \`valor\`, y quedan ${numero(bytes(solapada))}.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu struct',
    invitacion:
      'Arrastra los miembros, cambia sus tipos, empaquétala o haz el array más largo. Intenta bajar del tamaño que da el mejor orden.',
    configuracion: enC(MEDIDA, 16),
    horizonte: 12,
    fotogramas: [3, 7],
  },
];
