/** La ficha y las escenas de la mesa `texto`. */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { laQueSeCumple } from '../comun/apuestas.ts';
import type { Codificacion } from './codigos.ts';
import type { AccionDeTexto, AlFallar, ConfiguracionDeTexto, EstadoDeTexto, Linea } from './estado.ts';
import { letrasDe, medir, textoDe } from './programa.ts';
import { bytesEscritos, textoEscrito } from './textos.ts';

export const fichaDeTexto: FichaDeMesa = {
  id: 'lab01/texto',
  titulo: 'De la letra al byte',
  resumen:
    'Un programa corto en Python pasa un texto a bytes y unos bytes a texto. Se ve qué bits de cada letra van a cada byte, y cómo decide quien lee dónde acaba una y empieza la siguiente.',
  representa: [
    'Escribir y leer en UTF-8, UTF-16 y Latin-1 cualquiera de los 1\u202F112\u202F064 puntos que se pueden escribir. Está comprobado con todos, contra CPython y contra Node.',
    'Qué trozo da por perdido un lector que comprueba, y dónde vuelve a empezar. Es el mismo en CPython y en los navegadores.',
    'Las cuatro maneras de medir un texto: bytes, unidades de 16 bits, puntos de código y letras.',
    'Un lector que no comprueba nada, igual al programa en C `sin_mirar.c`.',
  ],
  omite: [
    'Que un lector de verdad mira muchos bytes a la vez. El resultado es el mismo.',
    'La marca de orden de bytes que algunos programas ponen al principio de un archivo.',
    'Qué puntos se dibujan juntos lo dicen las tablas de Unicode que lleva cada navegador. Con un emoji muy nuevo, uno viejo puede contar más letras.',
    'Las demás codificaciones, como Windows-1252, que se confunde a menudo con Latin-1 y pone comillas y el signo del euro donde Latin-1 tiene caracteres de control.',
  ],
  fuentes: [
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§3, §4 y §10' },
    { recurso: 'pike-2003-utf8-history', lugar: 'el texto entero' },
    { recurso: 'pike-thompson-1993-utf8-plan9', lugar: '«The Unicode Standard» y «UTF»' },
    { recurso: '09-2010-pep-0393-flexible-string-repr', lugar: '«Specification»' },
  ],
};

export type EscenarioDeTexto = Escenario<ConfiguracionDeTexto, EstadoDeTexto, AccionDeTexto>;

const escribe = (codificacion: Codificacion): Linea => ({ clase: 'escribe', codificacion });
const lee = (codificacion: Codificacion, alFallar: AlFallar = 'sustituir'): Linea => ({
  clase: 'lee',
  codificacion,
  alFallar,
});
const quitar = (desde: number): Linea => ({ clase: 'corta', desde });

const con = (texto: string, ...lineas: readonly Linea[]): ConfiguracionDeTexto => ({
  entrada: { clase: 'texto', texto },
  lineas,
});
const conBytes = (bytes: readonly number[], ...lineas: readonly Linea[]): ConfiguracionDeTexto => ({
  entrada: { clase: 'bytes', bytes },
  lineas,
});

const cuantosBytes = ({ bytes }: EstadoDeTexto): number => bytes.length;
const seLee = ({ texto }: EstadoDeTexto): string => textoDe(texto);

/* Las escenas ------------------------------------------------------------------------------------- */

const unaEnie: EscenarioDeTexto = {
  id: 'una-enie',
  titulo: 'Una eñe',
  invitacion:
    'Se guarda «año» en UTF-8 y después se lee. A un lado se lee como UTF-8 y al otro, como Latin-1. Los bytes son los mismos.',
  configuracion: con('año', escribe('utf-8'), lee('utf-8')),
  comparar: {
    rotulos: ['Leído como UTF-8', 'Leído como Latin-1'],
    configuracion: con('año', escribe('utf-8'), lee('latin-1')),
  },
  horizonte: 7,
  fotogramas: [0, 2, 3, 7],
  prediccion: {
    pregunta: '¿Cuántas letras lee cada uno?',
    opciones: ['3 y 3', '3 y 4', '4 y 4'],
    segun: 'las-dos-historias',
    correcta: ([uno, otro]) => {
      const [a, b] = [letrasDe(uno.estado.texto).length, letrasDe(otro.estado.texto).length];
      return laQueSeCumple(a === 3 && b === 3, a === 3 && b === 4, a === 4 && b === 4);
    },
    explicacion: ([{ estado: uno }, { estado: otro }]) =>
      `«año» ocupa ${cuantosBytes(uno)} bytes, ${bytesEscritos(uno.bytes)}, porque la eñe no cabe en uno. En UTF-8, \`C3\` empieza por \`110\` y avisa de que la letra sigue en el byte de al lado. En Latin-1 cada byte es una letra, y sale ${textoEscrito(otro.texto)}. En ninguno de los dos casos hay un error. Los bytes no dicen cómo hay que leerlos.`,
  },
};

const cuantoMideEsto: EscenarioDeTexto = {
  id: 'cuanto-mide-esto',
  titulo: '¿Cuánto mide esto?',
  invitacion:
    'Un pulgar hacia arriba con la piel de un tono medio. Se escribe en UTF-8 y, al lado, en UTF-16. Mira de cuántos puntos está hecho.',
  configuracion: con('👍🏽', escribe('utf-8')),
  comparar: {
    rotulos: ['En UTF-8', 'En UTF-16'],
    configuracion: con('👍🏽', escribe('utf-16-le')),
  },
  horizonte: 2,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Cuánto mide ese emoji según `length` en JavaScript?',
    opciones: ['1', '2', '4', '8'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { unidades } = medir(estado.texto);
      return laQueSeCumple(unidades === 1, unidades === 2, unidades === 4, unidades === 8);
    },
    explicacion: ([{ estado }]) => {
      const { bytes, unidades, puntos, letras } = medir(estado.texto);
      return `Mide ${unidades}. Una persona ve ${letras}. Está hecho de ${puntos} puntos, el pulgar y el tono de piel, y eso es lo que contesta Python. JavaScript guarda los textos en unidades de 16 bits, ninguno de los dos puntos cabe en una, y cuenta ${unidades}. En un archivo en UTF-8 ocupa ${bytes} bytes. Cortar un texto «a 3 de largo» puede partirlo por la mitad.`;
    },
  },
};

const UNA_LETRA_DE_DOS_MANERAS = '\u00E9e\u0301';

const dosVecesLaMismaLetra: EscenarioDeTexto = {
  id: 'dos-veces-la-misma-letra',
  titulo: 'Dos veces la misma letra',
  invitacion:
    'El texto es «éé», y las dos letras se ven iguales. La primera es un solo punto y la segunda, una «e» seguida de un acento que se le pega. Al lado, el texto se normaliza antes de escribirlo.',
  configuracion: con(UNA_LETRA_DE_DOS_MANERAS, escribe('utf-8')),
  comparar: {
    rotulos: ['Tal como viene', 'Normalizado'],
    configuracion: con(
      UNA_LETRA_DE_DOS_MANERAS,
      { clase: 'normaliza', forma: 'NFC' },
      escribe('utf-8'),
    ),
  },
  horizonte: 3,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Cuántos bytes ocupa «éé» en cada caso?',
    opciones: ['4 y 4', '5 y 4', '6 y 4', '5 y 5'],
    segun: 'las-dos-historias',
    correcta: ([tal, normal]) => {
      const [a, b] = [cuantosBytes(tal.estado), cuantosBytes(normal.estado)];
      return laQueSeCumple(a === 4 && b === 4, a === 5 && b === 4, a === 6 && b === 4, a === 5 && b === 5);
    },
    explicacion: ([{ estado: tal }, { estado: normal }]) =>
      `Sin tocarlo son ${bytesEscritos(tal.bytes)}: dos bytes de la primera «é», uno de la «e» y dos del acento. Una búsqueda de «é» encuentra una de las dos y se salta la otra, y dos contraseñas que se ven iguales pueden no serlo. Al normalizar con NFC, las dos pasan a ser el mismo punto y quedan ${bytesEscritos(normal.bytes)}.`,
  },
};

const PUNTO_DE_MAS = [0x2f, 0xc0, 0xae, 0x2e, 0x2f];

const bytesQueNoSonTexto: EscenarioDeTexto = {
  id: 'bytes-que-no-son-texto',
  titulo: 'Bytes que no son texto',
  invitacion:
    'Llegan de fuera los bytes `2F C0 AE 2E 2F`. Un servidor ha mirado que no lleven dentro `/../`, que son `2F 2E 2E 2F`, y los deja pasar. Al lado los lee un programa que no comprueba si son UTF-8 de verdad.',
  configuracion: conBytes(PUNTO_DE_MAS, lee('utf-8')),
  comparar: {
    rotulos: ['Comprobando', 'Sin mirar'],
    configuracion: conBytes(PUNTO_DE_MAS, lee('utf-8', 'sin-mirar')),
  },
  horizonte: 5,
  fotogramas: [0, 2, 3, 5],
  prediccion: {
    pregunta: '¿Qué lee el que no comprueba nada?',
    opciones: ['«/», dos signos ilegibles y «./»', '«/../»', '«/» y se para'],
    segun: 'las-dos-historias',
    correcta: ([, sinMirar]) => {
      const leido = seLee(sinMirar.estado);
      return laQueSeCumple(
        leido === '/\uFFFD\uFFFD./',
        leido === '/../',
        sinMirar.estado.parada !== null,
      );
    },
    explicacion: ([{ estado: comprobando }, { estado: sinMirar }]) =>
      `Lee ${textoEscrito(sinMirar.texto)}, la ruta que sube de carpeta. \`C0 AE\` rellena los huecos de una letra de dos bytes con el número del punto, que cabe en uno. UTF-8 lo prohíbe: cada letra se escribe solo de la manera más corta. Quien comprueba lee ${textoEscrito(comprobando.texto)}. Estos cinco bytes son el ejemplo de la RFC 3629, que cuenta que un virus muy extendido atacó así a los servidores web en 2001.`,
  },
};

const TROZO = 'ñ€😀';

const empezarPorLaMitad: EscenarioDeTexto = {
  id: 'empezar-por-la-mitad',
  titulo: 'Empezar por la mitad',
  invitacion:
    'Se escribe «ñ€😀» y se pierde el primer byte, como cuando se abre un archivo por cualquier sitio. A un lado está en UTF-8 y al otro, en UTF-16.',
  configuracion: con(TROZO, escribe('utf-8'), quitar(1), lee('utf-8')),
  comparar: {
    rotulos: ['En UTF-8', 'En UTF-16'],
    configuracion: con(TROZO, escribe('utf-16-le'), quitar(1), lee('utf-16-le')),
  },
  horizonte: 12,
  fotogramas: [0, 4, 5, 12],
  prediccion: {
    pregunta: '¿En cuál se salvan el € y la cara?',
    opciones: ['En los dos', 'Solo en UTF-8', 'Solo en UTF-16', 'En ninguno'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: enUtf8 }, { estado: enUtf16 }]) => {
      const [a, b] = [seLee(enUtf8).endsWith('€😀'), seLee(enUtf16).endsWith('€😀')];
      return laQueSeCumple(a && b, a && !b, !a && b, !a && !b);
    },
    explicacion: ([{ estado: enUtf8 }, { estado: enUtf16 }]) =>
      `En UTF-8 se lee ${textoEscrito(enUtf8.texto)}. El primer byte que queda empieza por \`10\`, así que es de en medio de una letra. Se tira, y el siguiente ya abre una. En UTF-16 los bytes van por parejas y nada dice cuál es el primero de cada una. Al faltar uno se juntan mal todos los de detrás, y sale ${textoEscrito(enUtf16.texto)}. Ken Thompson y Rob Pike diseñaron UTF-8 una noche de septiembre de 1992, o por ahí, porque a la propuesta que les habían enseñado le faltaba justo esto.`,
  },
};

const DOS_VECES = [escribe('utf-8'), lee('latin-1'), escribe('utf-8')];

const guardadoDosVeces: EscenarioDeTexto = {
  id: 'guardado-dos-veces',
  titulo: 'Leído mal y guardado otra vez',
  invitacion:
    'Bien guardado en UTF-8, «café» ocupa 5 bytes. Un programa lo lee como si fuera Latin-1 y lo guarda en UTF-8. Al lado, eso mismo pasa dos veces.',
  configuracion: con('café', ...DOS_VECES),
  comparar: {
    rotulos: ['Una vez', 'Dos veces'],
    configuracion: con('café', ...DOS_VECES, lee('latin-1'), escribe('utf-8')),
  },
  horizonte: 40,
  fotogramas: [0, 4, 9, 14],
  prediccion: {
    pregunta: '¿Cuántos bytes ocupa al final en cada caso?',
    opciones: ['5 y 5', '6 y 7', '7 y 9', '7 y 11'],
    segun: 'las-dos-historias',
    correcta: ([una, dos]) => {
      const [a, b] = [cuantosBytes(una.estado), cuantosBytes(dos.estado)];
      return laQueSeCumple(a === 5 && b === 5, a === 6 && b === 7, a === 7 && b === 9, a === 7 && b === 11);
    },
    explicacion: ([{ estado: una }, { estado: dos }]) =>
      `La «é» son dos bytes. Leídos como Latin-1 son dos letras, y ninguna de las dos es de ASCII, así que al guardarlas ocupan dos bytes cada una. Una vez da ${textoEscrito(una.texto)}, con ${cuantosBytes(una)} bytes. A la segunda se dobla otra vez, y son ${cuantosBytes(dos)}. Se puede deshacer si no se ha perdido ninguna por el camino: se escribe en Latin-1 y se lee en UTF-8, tantas veces como pasó.`,
  },
};

const libre: EscenarioDeTexto = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Escribe lo que quieras, o unos bytes en hexadecimal, y cambia la codificación con la que se guarda y la que se usa para leer. Prueba con tu nombre, con una bandera o con `F0 9F 98`.',
  configuracion: con('Ñandú 🇪🇸', escribe('utf-8'), lee('utf-8')),
  horizonte: 400,
  fotogramas: [0, 9],
};

export const escenariosDeTexto: readonly [EscenarioDeTexto, ...EscenarioDeTexto[]] = [
  unaEnie,
  cuantoMideEsto,
  dosVecesLaMismaLetra,
  bytesQueNoSonTexto,
  empezarPorLaMitad,
  guardadoDosVeces,
  libre,
];
