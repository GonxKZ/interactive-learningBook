/** Las escenas de la mesa. Los números de las explicaciones salen siempre de los finales. */
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { lineasTocadas } from '../comun/memoria.ts';
import { cuantas, decimal } from '../comun/texto.ts';
import { estructura } from './estructura.ts';
import { CASILLA, GRUPO, claveEn, clavesDe, distancia, sitioDe } from './modelo.ts';
import type { Operacion } from './modelo.ts';
import { direccionDe, dondeSeEncuentra, planear } from './planes.ts';
import type { Configuracion, Escena, Estado } from './tipos.ts';

const CON_CONTROL: Configuracion = {
  estrategia: 'control',
  capacidad: 32,
  carga: 87.5,
  semilla: 1,
  borrado: 'lapidas',
  deUnVistazo: true,
  bitsDeEtiqueta: 7,
  montonUsado: false,
  principio: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};
const CON_LISTAS: Configuracion = { ...CON_CONTROL, estrategia: 'listas', carga: 100, borrado: 'desplazar' };
const LINEAL: Configuracion = { ...CON_CONTROL, estrategia: 'lineal', carga: 90 };

const buscar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'buscar', clave }));
const poner = (clave: number): Operacion => ({ tipo: 'poner', clave });
const quitar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'quitar', clave }));

type Cuenta = 'lineas' | 'comparaciones' | 'saltos' | 'lecturas';
/** Lo que suman las operaciones terminadas, desde la número `primera` hasta la `ultima`, sin incluirla. */
const sumar = ({ estado }: Final<Estado>, cuenta: Cuenta, primera = 0, ultima?: number): number =>
  estado.terminadas.slice(primera, ultima).reduce((suma, { cuentas }) => suma + cuentas[cuenta], 0);

/** Cuál de tres intervalos contiene un número: por debajo de `primero`, entre los dos o por encima. */
const enCual = (numero: number, primero: number, segundo: number): number =>
  numero < primero ? 0 : numero < segundo ? 1 : 2;

const compara = (una: number, otra: number): number => (una < otra ? 0 : una > otra ? 1 : 2);

const media = (numeros: readonly number[]): number =>
  numeros.reduce((suma, numero) => suma + numero, 0) / numeros.length;

const DOCE = [23, 1, 84, 16, 3, 65, 93, 28, 47, 55, 61, 49];

const dieciseisDeUnVistazo: Escena = {
  id: 'dieciseis-de-un-vistazo',
  titulo: 'Dieciséis casillas de un vistazo',
  invitacion:
    'Las dos historias buscan las mismas claves en la misma tabla. La primera compara los dieciséis bytes de control con una sola instrucción y la segunda, uno a uno.',
  configuracion: { ...CON_CONTROL, capacidad: 16, inicial: DOCE, programa: buscar(47, 61, 18) },
  comparar: {
    rotulos: ['De una vez', 'Uno a uno'],
    configuracion: {
      ...CON_CONTROL,
      capacidad: 16,
      deUnVistazo: false,
      inicial: DOCE,
      programa: buscar(47, 61, 18),
    },
  },
  horizonte: 20,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Qué se ahorra la que compara los dieciséis bytes con una instrucción?',
    opciones: ['Comparaciones y líneas de caché', 'Solo comparaciones', 'Solo líneas de caché', 'Nada'],
    segun: 'las-dos-historias',
    correcta: ([juntos, sueltos]) => {
      const menosLineas = sumar(juntos, 'lineas') < sumar(sueltos, 'lineas');
      const menosComparaciones = sumar(juntos, 'comparaciones') < sumar(sueltos, 'comparaciones');
      if (menosLineas) return menosComparaciones ? 0 : 2;
      return menosComparaciones ? 1 : 3;
    },
    explicacion: ([juntos, sueltos]) =>
      `En las tres búsquedas hace ${sumar(juntos, 'comparaciones')} comparaciones frente a ${sumar(sueltos, 'comparaciones')}, y las dos tocan ${cuantas(sumar(juntos, 'lineas'), 'línea', 'líneas')}. ` +
      'Los dieciséis bytes están juntos y llegan en el mismo viaje se miren como se miren. Lo que se ahorra es trabajo del procesador cuando ya los tiene.',
  },
};

const VEINTISEIS = [
  4, 1, 55, 89, 25, 39, 94, 6, 24, 11, 27, 44, 85, 87, 67, 47, 21, 37, 91, 57, 18, 93, 29, 82, 14, 52,
];
const SEIS_QUE_NO_ESTAN = buscar(5, 62, 70, 13, 98, 36);
/**
 * Las claves que se han leído. Cada lectura trae los dieciséis bytes de control de un grupo o los ocho de
 * una clave, y ninguna búsqueda lee dos veces lo mismo: los bytes dicen cuántas hubo de cada una.
 */
const leidas = ({ estado }: Final<Estado>): number =>
  estado.terminadas.reduce(
    (suma, { cuentas }) => suma + (GRUPO * cuentas.lecturas - cuentas.bytesUtiles) / CASILLA,
    0,
  );

const sieteBitsBastan: Escena = {
  id: 'siete-bits-bastan',
  titulo: 'Una etiqueta de siete bits',
  invitacion:
    'Busca seis claves que no están en una tabla con veintiséis. Cada vez que una etiqueta coincide hay que ir a leer la clave. La segunda historia guarda etiquetas de dos bits.',
  configuracion: { ...CON_CONTROL, inicial: VEINTISEIS, programa: SEIS_QUE_NO_ESTAN },
  comparar: {
    rotulos: ['Siete bits', 'Dos bits'],
    configuracion: {
      ...CON_CONTROL,
      bitsDeEtiqueta: 2,
      inicial: VEINTISEIS,
      programa: SEIS_QUE_NO_ESTAN,
    },
  },
  horizonte: 60,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: '¿Cuántas claves tiene que leer la tabla de siete bits para saber que las seis no están?',
    opciones: ['Ninguna', 'Seis, una por búsqueda', 'Unas ochenta, todas las de cada grupo'],
    segun: 'las-dos-historias',
    correcta: ([siete]) => enCual(leidas(siete), 1, 20),
    explicacion: ([siete, dos]) =>
      `Con siete bits lee ${leidas(siete)}; con dos, ${leidas(dos)}. ` +
      'Dos claves cualesquiera coinciden en siete bits una vez de cada 128, así que en un grupo con sus dieciséis casillas llenas hay una falsa alarma cada ocho búsquedas. Cada bit que se quita las duplica.',
  },
};

/** Con la semilla de la escena, a todas les toca el grupo 0, y la última ya no cabe. */
const DIECISIETE_DEL_MISMO_GRUPO = [1, 4, 11, 13, 14, 17, 19, 20, 28, 29, 30, 36, 38, 39, 41, 42, 45];
const DESPUES_DE_BORRAR = [...quitar(14), ...buscar(45), poner(45)];

const laLapida: Escena = {
  id: 'la-lapida',
  titulo: 'Quitar una clave de un grupo lleno',
  invitacion:
    'El grupo 0 se llenó y la clave 45, que también era suya, tuvo que irse al otro. Quita la 14 del grupo lleno y busca la 45. Una historia deja una lápida y la otra vacía la casilla sin más.',
  configuracion: { ...CON_CONTROL, inicial: DIECISIETE_DEL_MISMO_GRUPO, programa: DESPUES_DE_BORRAR },
  comparar: {
    rotulos: ['Con lápida', 'Vaciando la casilla'],
    configuracion: {
      ...CON_CONTROL,
      borrado: 'a-lo-bruto',
      inicial: DIECISIETE_DEL_MISMO_GRUPO,
      programa: DESPUES_DE_BORRAR,
    },
  },
  horizonte: 30,
  fotogramas: [0, 3, 4, 6],
  prediccion: {
    pregunta: '¿En cuál de las dos se encuentra la 45, que nadie ha tocado?',
    opciones: ['En las dos', 'Solo con lápida', 'Solo vaciando la casilla', 'En ninguna'],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => {
      const seEncuentra = ({ estado }: Final<Estado>): boolean =>
        estado.terminadas[1]?.resultado.tipo === 'esta';
      if (seEncuentra(con)) return seEncuentra(sin) ? 0 : 1;
      return seEncuentra(sin) ? 2 : 3;
    },
    explicacion: ([, sin]) => {
      const { memoria, cabecera } = sin.estado.datos;
      const veces = Array.from({ length: cabecera.tabla.capacidad }, (_, casilla) =>
        claveEn(memoria, cabecera.tabla, casilla),
      ).filter((clave) => clave === 45).length;
      return (
        'Una búsqueda pasa a otro grupo solo si el suyo está lleno. Al vaciar la casilla de la 14, el grupo 0 parece uno en el que siempre hubo sitio, y la búsqueda de la 45 se para ahí. ' +
        `Como no la encuentra, al volver a ponerla queda ${cuantas(veces, 'vez', 'veces')} en la tabla. La lápida dice las dos cosas: aquí no hay clave, y sigue buscando.`
      );
    },
  },
};

const MUCHAS_QUITADAS = [...quitar(18, 86, 33, 6, 30, 95), ...buscar(12, 76, 75)];
const DOCE_SEGUIDAS = [18, 86, 33, 6, 30, 95, 77, 66, 63, 73, 74, 2];

const borradoConLapidas: Escena = {
  id: 'borrado-con-lapidas',
  titulo: 'Una tabla llena de lápidas',
  invitacion:
    'Se quitan seis de las doce claves de una tabla con sondeo lineal y luego se buscan tres que no están. Una historia deja lápidas y la otra corre las claves de detrás para cerrar el hueco.',
  configuracion: { ...LINEAL, capacidad: 16, inicial: DOCE_SEGUIDAS, programa: MUCHAS_QUITADAS },
  comparar: {
    rotulos: ['Lápidas', 'Cerrar el hueco'],
    configuracion: {
      ...LINEAL,
      capacidad: 16,
      borrado: 'desplazar',
      inicial: DOCE_SEGUIDAS,
      programa: MUCHAS_QUITADAS,
    },
  },
  horizonte: 70,
  fotogramas: [0, 2, 12, 16],
  prediccion: {
    pregunta:
      '¿Cuántas casillas miran las tres últimas búsquedas en la tabla con lápidas, que está medio vacía?',
    opciones: ['Tres o cuatro', 'Unas diez', 'Más de veinte'],
    segun: 'las-dos-historias',
    correcta: ([lapidas]) => enCual(sumar(lapidas, 'comparaciones', 6), 6, 20),
    explicacion: ([lapidas, huecos]) =>
      `Miran ${sumar(lapidas, 'comparaciones', 6)} casillas, y ${sumar(huecos, 'comparaciones', 6)} en la otra tabla, que guarda las mismas seis claves. ` +
      'Quitar una clave dejando una lápida cuesta una escritura, y la pagan después todas las búsquedas que pasan por ella. La tabla está medio vacía y se recorre como si siguiera llena. ' +
      `Cerrar el hueco se paga al quitar: en las seis veces mira ${sumar(huecos, 'comparaciones', 0, 6)} casillas, frente a ${sumar(lapidas, 'comparaciones', 0, 6)} con lápidas. ` +
      `Contando las nueve operaciones, una toca ${sumar(lapidas, 'lineas')} líneas de caché y la otra, ${sumar(huecos, 'lineas')}.`,
  },
};

const CATORCE = [...DOCE, 15, 96];
const LLENA_CON_CONTROL: Configuracion = {
  ...CON_CONTROL,
  capacidad: 16,
  inicial: CATORCE,
  programa: [poner(22), ...buscar(23)],
};
const LLENA_CON_LISTAS: Configuracion = {
  ...CON_LISTAS,
  capacidad: 16,
  carga: 88,
  inicial: CATORCE,
  programa: [poner(22), ...buscar(23)],
};

/** Si la clave sigue en la dirección en la que estaba al empezar la escena. */
const sigueDondeEstaba = ({ estado }: Final<Estado>, configuracion: Configuracion, clave: number): boolean =>
  direccionDe(estado.datos, clave) === direccionDe(estructura.montar(configuracion).datos, clave);

const cuandoSeLlena: Escena = {
  id: 'cuando-se-llena',
  titulo: 'Cuando se llena',
  invitacion:
    'En las dos tablas caben catorce claves y ya hay catorce. Pon otra y mira adónde va a parar cada una.',
  configuracion: LLENA_CON_CONTROL,
  comparar: { rotulos: ['Bytes de control', 'Listas'], configuracion: LLENA_CON_LISTAS },
  horizonte: 30,
  fotogramas: [0, 2, 3, 6],
  prediccion: {
    pregunta: '¿Dónde sigue valiendo la dirección de la clave 23 que otra parte del programa tenía apuntada?',
    opciones: ['En las dos', 'Solo en la de bytes de control', 'Solo en la de listas', 'En ninguna'],
    segun: 'las-dos-historias',
    correcta: ([control, listas]) => {
      const enListas = sigueDondeEstaba(listas, LLENA_CON_LISTAS, 23);
      if (sigueDondeEstaba(control, LLENA_CON_CONTROL, 23)) return enListas ? 0 : 1;
      return enListas ? 2 : 3;
    },
    explicacion: ([control, listas]) =>
      `Las dos piden un array nuevo y recorren las catorce claves, así que poner la decimoquinta toca ${sumar(control, 'lineas')} y ${sumar(listas, 'lineas')} líneas contando la búsqueda. ` +
      'La diferencia está en qué se mueve. Una tabla copia las claves en casillas nuevas y la otra vuelve a colgar los mismos nodos. Por eso `std::unordered_map` promete que las referencias a sus elementos aguantan un crecimiento y `absl::flat_hash_map` no.',
  },
};

/** Con la semilla 0, a las doce les toca el cubo 3. */
const DOCE_AL_CUBO_3 = [23, 26, 49, 50, 65, 97, 147, 148, 165, 166, 169, 188];

const todasAlMismoSitio: Escena = {
  id: 'todas-al-mismo-sitio',
  titulo: 'Todas al mismo sitio',
  invitacion:
    'Alguien que conoce la función hash ha elegido doce claves que caen en el mismo cubo. En la segunda historia, la tabla arranca con una semilla que esa persona no sabe. Busca la primera que entró.',
  configuracion: {
    ...CON_LISTAS,
    capacidad: 16,
    semilla: 0,
    inicial: DOCE_AL_CUBO_3,
    programa: buscar(23, 97),
  },
  comparar: {
    rotulos: ['Semilla conocida', 'Semilla secreta'],
    configuracion: {
      ...CON_LISTAS,
      capacidad: 16,
      semilla: 7,
      inicial: DOCE_AL_CUBO_3,
      programa: buscar(23, 97),
    },
  },
  horizonte: 40,
  fotogramas: [0, 2, 13],
  prediccion: {
    pregunta: '¿Cuántos nodos lee la tabla de la semilla conocida para encontrar la clave 23?',
    opciones: ['Uno o dos', 'Unos seis, la mitad', 'Los doce'],
    segun: 'las-dos-historias',
    correcta: ([conocida]) => enCual(conocida.estado.terminadas[0]?.cuentas.saltos ?? 0, 3, 12),
    explicacion: ([conocida, secreta]) =>
      `Lee ${conocida.estado.terminadas[0]?.cuentas.saltos ?? 0}, porque cada nodo nuevo se cuelga el primero y la 23 fue la primera en entrar. Con otra semilla lee ${secreta.estado.terminadas[0]?.cuentas.saltos ?? 0}. ` +
      'Las claves son las mismas en las dos. Quien no conoce la semilla no puede calcular a qué cubo irá cada una. Por eso conviene elegirla al azar cada vez que arranca el programa.',
  },
};

const VEINTICUATRO = [
  891, 640, 465, 417, 181, 762, 295, 61, 531, 375, 989, 754, 139, 128, 725, 691, 334, 911, 290, 13, 905, 936,
  8, 821,
];
/** Cuatro búsquedas que en las dos tablas cuestan lo que la media de las veinticuatro. */
const CUATRO_CORRIENTES = buscar(725, 8, 128, 334);

const swisstableFrenteALista: Escena = {
  id: 'swisstable-frente-a-lista',
  titulo: 'Bytes de control frente a listas',
  invitacion:
    'Las dos tablas tienen las mismas veinticuatro claves. Las cuatro que se buscan cuestan lo que la media. Los nodos de las listas se pidieron en un montón que ya se había usado, y están donde había hueco.',
  configuracion: { ...CON_CONTROL, inicial: VEINTICUATRO, programa: CUATRO_CORRIENTES },
  comparar: {
    rotulos: ['Bytes de control', 'Listas'],
    configuracion: {
      ...CON_LISTAS,
      montonUsado: true,
      inicial: VEINTICUATRO,
      programa: CUATRO_CORRIENTES,
    },
  },
  horizonte: 40,
  fotogramas: [0, 2, 4, 8],
  prediccion: {
    pregunta: '¿Cuántos saltos de puntero da la tabla con bytes de control en las cuatro búsquedas?',
    opciones: ['Ninguno', 'Cuatro, uno por búsqueda', 'Los mismos que la de listas'],
    segun: 'las-dos-historias',
    correcta: ([control, listas]) => {
      const saltos = sumar(control, 'saltos');
      return saltos === 0 ? 0 : saltos === sumar(listas, 'saltos') ? 2 : 1;
    },
    explicacion: ([control, listas]) =>
      `Da ${sumar(control, 'saltos')} y la de listas, ${sumar(listas, 'saltos')}. En líneas son ${sumar(control, 'lineas')} frente a ${sumar(listas, 'lineas')}. ` +
      'La tabla de bytes de control también tiene que esperar, pero una vez: hasta que los ve no sabe qué casilla leer. ' +
      `En una lista se espera en cada nodo, porque dentro está la dirección del siguiente. En la más larga de las cuatro hay ${Math.max(0, ...listas.estado.terminadas.map(({ cuentas }) => cuentas.saltos))} seguidos, y ninguno se puede adelantar.`,
  },
};

const CINCUENTA_Y_SIETE = [
  203, 361, 48, 790, 408, 965, 363, 775, 956, 343, 871, 184, 735, 906, 580, 687, 999, 381, 815, 502, 360, 492,
  822, 991, 693, 427, 66, 396, 765, 608, 312, 644, 903, 641, 402, 568, 238, 255, 547, 729, 96, 846, 772, 981,
  834, 678, 129, 684, 411, 600, 563, 916, 302, 106, 753, 425, 704,
];
/** Seis búsquedas que en las dos tablas cuestan lo que la media de las cincuenta y siete. */
const SEIS_CORRIENTES = buscar(360, 956, 916, 704, 693, 427);

/**
 * Las líneas que toca de media buscar una clave que no está. Solo depende de la casilla o el cubo que le
 * toque, así que se busca una por cada uno.
 */
function lineasSiNoEsta({ estado: { datos } }: Final<Estado>): number {
  const { forma, cabecera } = datos;
  const { tabla } = cabecera;
  const dentro = new Set(clavesDe(datos, tabla));
  const lineas = new Map<number, number>();
  for (let clave = 0; lineas.size < tabla.capacidad; clave += 1) {
    const sitio = sitioDe(forma, tabla, clave);
    if (dentro.has(clave) || lineas.has(sitio)) continue;
    const accesos = planear(datos, { tipo: 'buscar', clave }).pasos.flatMap((paso) => paso.accesos);
    lineas.set(sitio, lineasTocadas(accesos, L1D_ZEN4.bytesPorLinea).length);
  }
  return media([...lineas.values()]);
}

const encadenamientoFrenteASondeo: Escena = {
  id: 'encadenamiento-frente-a-sondeo',
  titulo: 'Seguir la lista o probar la siguiente',
  invitacion:
    'Cincuenta y siete claves en 64 sitios, casi el noventa por ciento. Una tabla cuelga las que chocan de una lista y la otra las deja en la primera casilla libre que haya detrás. Busca seis, que juntas cuestan lo que la media.',
  configuracion: { ...LINEAL, capacidad: 64, inicial: CINCUENTA_Y_SIETE, programa: SEIS_CORRIENTES },
  comparar: {
    rotulos: ['Sondeo lineal', 'Listas'],
    configuracion: {
      ...CON_LISTAS,
      capacidad: 64,
      montonUsado: true,
      inicial: CINCUENTA_Y_SIETE,
      programa: SEIS_CORRIENTES,
    },
  },
  horizonte: 40,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: '¿Cuál de las dos toca menos líneas de caché en las seis búsquedas?',
    opciones: ['La de sondeo lineal', 'La de listas', 'Las mismas'],
    segun: 'las-dos-historias',
    correcta: ([lineal, listas]) => compara(sumar(lineal, 'lineas'), sumar(listas, 'lineas')),
    explicacion: ([lineal, listas]) =>
      `La de sondeo lineal toca ${sumar(lineal, 'lineas')} líneas y la de listas, ${sumar(listas, 'lineas')}, aunque la primera compara ${sumar(lineal, 'comparaciones')} claves y la segunda ${sumar(listas, 'comparaciones')}. ` +
      'En una línea caben ocho casillas seguidas, y mirar la de al lado solo cuesta otro viaje una vez de cada ocho. ' +
      `Las seis claves están en la tabla. Con una que no está es distinto: el sondeo no se para hasta dar con una casilla vacía y, con la tabla tan llena, toca ${decimal(lineasSiNoEsta(lineal))} líneas de media. La de listas, ${decimal(lineasSiNoEsta(listas))}.`,
  },
};

const VEINTIOCHO = [
  1, 43, 98, 32, 51, 5, 28, 70, 8, 26, 91, 69, 24, 95, 79, 39, 52, 10, 40, 61, 31, 16, 68, 25, 97, 89, 21, 47,
];
/** Casillas que mira la búsqueda de cada una de las claves que hay dentro. */
const miradas = ({ estado: { datos } }: Final<Estado>): readonly number[] =>
  VEINTIOCHO.map(
    (clave) => 1 + distancia(datos.forma, datos.cabecera.tabla, clave, dondeSeEncuentra(datos, clave) ?? 0),
  );
const robinHood: Escena = {
  id: 'robin-hood',
  titulo: 'Quitarle el sitio al que está cerca',
  invitacion:
    'Las dos tablas tienen las mismas veintiocho claves en 32 casillas. En la segunda, una clave que llega de lejos se queda la casilla de otra que está más cerca de la suya. Busca la 89 y después la 102, que no está.',
  configuracion: {
    ...LINEAL,
    borrado: 'desplazar',
    inicial: VEINTIOCHO,
    programa: buscar(89, 102),
  },
  comparar: {
    rotulos: ['Sondeo lineal', 'Robin Hood'],
    configuracion: {
      ...LINEAL,
      estrategia: 'robin-hood',
      borrado: 'desplazar',
      inicial: VEINTIOCHO,
      programa: buscar(89, 102),
    },
  },
  horizonte: 30,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Cuánto baja con Robin Hood la media de casillas que hay que mirar para encontrar una clave?',
    opciones: ['Nada', 'Un poco', 'A la mitad o menos'],
    segun: 'las-dos-historias',
    correcta: ([lineal, robin]) => {
      const queda = media(miradas(robin)) / media(miradas(lineal));
      return queda >= 1 ? 0 : queda > 0.5 ? 1 : 2;
    },
    explicacion: ([lineal, robin]) =>
      `La media es de ${decimal(media(miradas(lineal)))} casillas en una y de ${decimal(media(miradas(robin)))} en la otra: lo que gana una clave lo pierde la que se va. ` +
      `Cambia el reparto. La que peor está pasa de ${Math.max(...miradas(lineal))} casillas a ${Math.max(...miradas(robin))}. ` +
      `Buscar la 102, que no está, pasa de ${numeroEscrito(lineal.estado.terminadas[1]?.cuentas.comparaciones ?? 0)} a ${numeroEscrito(robin.estado.terminadas[1]?.cuentas.comparaciones ?? 0)}, porque basta con ver una clave más cerca de su sitio para saber que no puede estar más allá.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige la tabla, cuánto se llena antes de crecer y cómo borra. Pon, busca y quita las claves que quieras.',
  configuracion: {
    ...CON_CONTROL,
    capacidad: 16,
    inicial: DOCE,
    programa: [poner(7), ...buscar(28), ...quitar(65), poner(90), poner(33), ...buscar(65)],
  },
  horizonte: 60,
  fotogramas: [0, 2, 6],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  dieciseisDeUnVistazo,
  sieteBitsBastan,
  laLapida,
  borradoConLapidas,
  cuandoSeLlena,
  todasAlMismoSitio,
  swisstableFrenteALista,
  encadenamientoFrenteASondeo,
  robinHood,
  libre,
];
