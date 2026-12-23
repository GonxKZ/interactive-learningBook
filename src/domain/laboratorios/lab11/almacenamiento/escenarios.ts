/** Escenas de la mesa `lab11/almacenamiento`. Las cifras de cada explicación salen de la propia historia. */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { sortear, sortearEntero } from '../comun/sorteo.ts';
import { cuantos, numero, porcentaje } from '../comun/texto.ts';
import { RAIZ, capacidadesDe, hojasDe } from './arbol.ts';
import { buscarCelda } from './comun.ts';
import type { Medidas, Operacion, Regla } from './comun.ts';
import { amplificaciones, bytesDelRegistro, bytesEnDisco, visible } from './estado.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import { NADA_SE_PIERDE, invariantesDeAlmacen } from './invariantes.ts';
import type { FormaDeLsm } from './lsm.ts';
import { bytes } from './narracion.ts';

type EscenaDeAlmacen = Escenario<ConfiguracionDeAlmacen, EstadoDeAlmacen, AccionDeAlmacen>;

/** Páginas pequeñas, para que quepan en el dibujo: cuatro claves por hoja y cinco hijas por rama. */
const PEQUENAS: Medidas = { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 };
/** Páginas de 4 KiB: cuarenta claves por hoja. */
const DE_VERDAD: Medidas = { pagina: 4096, celda: 100, clave: 20, cabeceraDeApunte: 24 };

const FORMA: FormaDeLsm = {
  politica: 'niveles',
  enMemoria: 8,
  enNivelCero: 2,
  razon: 4,
  porTabla: 8,
  porPagina: 4,
  bitsPorClave: 10,
};

const base = {
  motor: 'arbol',
  medidas: PEQUENAS,
  marcos: 6,
  controlCada: 8,
  forma: FORMA,
  deUnaVez: 0,
  quitadas: [],
  cortes: 0,
  previas: [],
  pedidos: [],
  guion: [],
} as const satisfies ConfiguracionDeAlmacen;

const pon = (clave: number): Operacion => ({ tipo: 'pon', clave });
const lee = (clave: number): Operacion => ({ tipo: 'lee', clave });
const borra = (clave: number): Operacion => ({ tipo: 'borra', clave });

const hasta = (cuantas: number): readonly number[] =>
  Array.from({ length: cuantas }, (_, orden) => orden + 1);

/** Las claves del 1 al `cuantas`, en un orden que no se parece al suyo. */
const revueltas = (cuantas: number, semilla: number): readonly number[] =>
  hasta(cuantas).toSorted(
    (una, otra) => sortear(semilla, `orden-${una}`) - sortear(semilla, `orden-${otra}`),
  );

const alAzar = (cuantas: number, maxima: number, semilla: number): readonly number[] =>
  hasta(cuantas).map((vez) => sortearEntero(semilla, `clave-${vez}`, 1, maxima));

const seCumple = (nombre: string, estado: EstadoDeAlmacen): boolean =>
  invariantesDeAlmacen.find((uno) => uno.nombre === nombre)?.seCumple(estado) !== false;

/** Bytes que han llegado al disco. */
const escritos = ({ cuentas }: EstadoDeAlmacen): number => cuentas.enElRegistro + cuentas.enLosDatos;

/* ── 1 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const unByte: EscenaDeAlmacen = {
  id: 'la-pagina-entera-por-un-byte',
  titulo: 'Cambiar una sola clave',
  invitacion:
    'Sesenta claves en páginas de 4096 bytes. Un cliente cambia una, que con su valor son 100 bytes. Sigue el cambio hasta que esté en su sitio del disco.',
  configuracion: {
    ...base,
    medidas: DE_VERDAD,
    controlCada: 1,
    previas: hasta(60),
    pedidos: [pon(42)],
  },
  horizonte: 10,
  fotogramas: [0, 2, 3, 4, 5],
  prediccion: {
    pregunta: '¿Cuántos bytes acaban escritos en el disco por esos 100?',
    opciones: ['Poco más de 100', 'Unos 4000', 'Más de 8000'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (escritos(estado) < 1000 ? 0 : escritos(estado) < 6000 ? 1 : 2),
    explicacion: ([{ estado }]) =>
      `${bytes(escritos(estado))}: ${numero(estado.cuentas.enElRegistro)} en el registro y ${numero(estado.cuentas.enLosDatos)} en la página. La página se escribe entera, aunque solo haya cambiado una clave. Y como se puede ir la luz a mitad, antes de tocarla se deja una copia completa en el registro. El segundo cambio de la misma página, si llega antes de que se vacíe el registro, ya solo apunta ${bytes(estado.escena.medidas.cabeceraDeApunte + estado.escena.medidas.celda)}.`,
  },
};

/* ── 2 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const doce: ConfiguracionDeAlmacen = {
  ...base,
  deUnaVez: 1,
  marcos: 4,
  previas: revueltas(48, 3),
  pedidos: alAzar(12, 48, 11).map(pon),
};

const apuntarAhora: EscenaDeAlmacen = {
  id: 'apuntar-ahora-ordenar-luego',
  titulo: 'Las mismas escrituras en dos sitios',
  invitacion:
    'Doce claves que ya existían cambian de valor. A la izquierda las guarda un árbol, y a la derecha, un LSM. Mira adónde va cada una y cuándo se mueve el disco.',
  configuracion: doce,
  comparar: { rotulos: ['Árbol B+', 'LSM'], configuracion: { ...doce, motor: 'lsm' } },
  horizonte: 16,
  fotogramas: [0, 1, 8, 9, 10, 13],
  prediccion: {
    pregunta: '¿Qué tiene que leer del disco cada uno antes de poder guardar una clave?',
    opciones: [
      'Los dos, la página donde está la versión de antes',
      'El árbol, la hoja que le toca; el LSM, nada',
      'Ninguno: escribir no necesita leer',
    ],
    segun: 'las-dos-historias',
    correcta: ([arbol, lsm]) => {
      if (arbol.estado.cuentas.leidasAlEscribir === 0) return 2;
      return lsm.estado.cuentas.leidasAlEscribir > 0 ? 0 : 1;
    },
    explicacion: ([arbol, lsm]) =>
      `El árbol ha leído ${cuantos(arbol.estado.cuentas.leidasAlEscribir, 'página')} para poder cambiarlas, porque cada clave tiene su sitio y hay que ir a buscarlo. El LSM no ha leído ninguna: apunta la clave al final del registro, la deja ordenada en memoria y no mira si ya existía. El trabajo no desaparece, se queda para luego. Ahora hay versiones viejas en las tablas, y ordenarlo todo costará más escrituras.${lsm.estado.cuentas.enLosDatos === 0 ? '' : ` De momento van ${bytes(lsm.estado.cuentas.enLosDatos)}.`}`,
  },
};

/* ── 3 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const muchas: ConfiguracionDeAlmacen = {
  ...base,
  motor: 'lsm',
  deUnaVez: 40,
  pedidos: alAzar(128, 64, 7).map(pon),
};

const fundirNiveles: EscenaDeAlmacen = {
  id: 'fundir-niveles',
  titulo: 'Dos maneras de ordenar',
  invitacion:
    'Las mismas 128 escrituras en dos LSM. Uno ordena por niveles: cada tabla que baja se funde con las que pisa. El otro ordena por tamaños: espera a tener cuatro parecidas y las funde en una. Cada paso llena la memoria, la vuelca o funde.',
  configuracion: muchas,
  comparar: {
    rotulos: ['Por niveles', 'Por tamaños'],
    configuracion: { ...muchas, forma: { ...FORMA, politica: 'tamanos' } },
  },
  horizonte: 90,
  fotogramas: [0, 2, 4, 5, 20],
  prediccion: {
    pregunta: '¿Cuál de los dos escribe más en el disco para guardar lo mismo?',
    opciones: ['El que va por niveles', 'El que va por tamaños', 'Los dos escriben casi lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([niveles, tamanos]) => {
      const [uno, otro] = [escritos(niveles.estado), escritos(tamanos.estado)];
      if (Math.max(uno, otro) < 1.1 * Math.min(uno, otro)) return 2;
      return uno > otro ? 0 : 1;
    },
    explicacion: ([niveles, tamanos]) => {
      const [uno, otro] = [amplificaciones(niveles.estado), amplificaciones(tamanos.estado)];
      return `Por cada byte de los clientes, el que va por niveles ha escrito ${numero(uno.escritura ?? 0, 1)}, y el que va por tamaños, ${numero(otro.escritura ?? 0, 1)}. Al bajar una tabla hay que volver a escribir también las del nivel de abajo que pisa, aunque no hayan cambiado. A cambio queda más recogido: ocupa ${numero(uno.espacio ?? 0, 1)} veces lo que valen sus datos, y el otro, ${numero(otro.espacio ?? 0, 1)}. Y para buscar una clave, por niveles hay que mirar en una tabla de cada nivel; por tamaños, en todas.`;
    },
  },
};

/* ── 4 ─────────────────────────────────────────────────────────────────────────────────────────────── */

/** La clave 31 nunca se guarda: las que hay son todas pares. */
const buscada: ConfiguracionDeAlmacen = {
  ...base,
  motor: 'lsm',
  forma: { ...FORMA, politica: 'tamanos', razon: 8 },
  previas: revueltas(48, 5).map((clave) => 2 * clave),
  pedidos: [lee(31)],
};

const dondeEsta: EscenaDeAlmacen = {
  id: 'donde-esta-esta-clave',
  titulo: 'Buscar algo que no está',
  invitacion:
    'En las tablas hay 48 claves, todas pares. Un cliente pregunta por la 31. A la izquierda, cada tabla lleva un filtro de Bloom; a la derecha, ninguno.',
  configuracion: buscada,
  comparar: {
    rotulos: ['Con filtros', 'Sin filtros'],
    configuracion: { ...buscada, forma: { ...buscada.forma, bitsPorClave: 0 } },
  },
  horizonte: 12,
  fotogramas: [0, 1, 2, 4],
  prediccion: {
    pregunta: '¿Cuántas páginas hay que leer para estar seguro de que la 31 no está?',
    opciones: [
      'Una en los dos: las tablas están ordenadas',
      'Una por tabla sin filtros, y ninguna con ellos',
      'Todas las páginas de todas las tablas en los dos',
    ],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => {
      if (con.estado.cuentas.leidasAlConsultar < sin.estado.cuentas.leidasAlConsultar) return 1;
      return sin.estado.cuentas.leidasAlConsultar <= 1 ? 0 : 2;
    },
    explicacion: ([con, sin]) =>
      `Sin filtros, ${numero(sin.estado.cuentas.leidasAlConsultar)}. Cualquier tabla puede tenerla, y en cada una hay que leer la página en la que estaría. Con ellos, ${numero(con.estado.cuentas.leidasAlConsultar)}. Un filtro ocupa ${numero(con.estado.escena.forma.bitsPorClave)} bits por clave, cabe en memoria y puede decir «seguro que no». Lo que no puede decir es «seguro que sí»: alguna vez manda leer una página para nada.`,
  },
};

/* ── 5 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const BORRADA = 20;

/** Las doce de antes acaban juntas en una tabla del nivel 2. Las seis nuevas llenan la memoria dos veces. */
const conLapida = (quitadas: readonly Regla[]): ConfiguracionDeAlmacen => ({
  ...base,
  motor: 'lsm',
  forma: { ...FORMA, politica: 'tamanos', enMemoria: 3, razon: 2 },
  quitadas,
  previas: [BORRADA, 3, 14, 26, 9, 29, 1, 17, 6, 22, 12, 30],
  pedidos: [borra(BORRADA), ...[4, 27, 11, 23, 8].map(pon), lee(BORRADA)],
});

const borrarEsEscribir: EscenaDeAlmacen = {
  id: 'borrar-es-escribir',
  titulo: 'Borrar es escribir',
  invitacion:
    'Un cliente borra la clave 20. Las tablas no se pueden cambiar, así que se guarda una lápida que la tapa. A la izquierda, la primera fusión tira la lápida, que ya parece un estorbo. A la derecha se conserva. Al final, alguien pregunta por la 20.',
  configuracion: conLapida(['guardar-las-lapidas']),
  comparar: { rotulos: ['Tirarla pronto', 'Conservarla'], configuracion: conLapida([]) },
  horizonte: 40,
  fotogramas: [0, 1, 3, 9],
  prediccion: {
    pregunta: '¿Qué se le contesta al que pregunta por la 20 si la lápida se tiró pronto?',
    opciones: [
      'Que no está: ya se había borrado',
      'La versión de antes, como si nadie la hubiera borrado',
      'Que hay un error, porque falta la lápida',
    ],
    segun: 'las-dos-historias',
    correcta: ([pronto]) => (visible(pronto.estado, BORRADA) === null ? 0 : 1),
    explicacion: ([pronto, conservada]) =>
      `La lápida bajó un nivel, se perdió en la fusión y dejó al descubierto la versión ${numero(visible(pronto.estado, BORRADA) ?? 0)}, que seguía más abajo. ${visible(conservada.estado, BORRADA) === null ? 'Si se conserva, tapa la vieja hasta que las dos se encuentran en la misma fusión.' : 'Conservarla tampoco ha servido.'} Por eso borrar mucho en un LSM hace que ocupe más durante un tiempo: cada borrado es otra escritura, y lo borrado sigue ahí hasta que le toca.`,
  },
};

/* ── 6 ─────────────────────────────────────────────────────────────────────────────────────────────── */

/** Las seis que ya están, y las dos que se escriben mientras se puede ir la luz. */
const GUARDADAS = [10, 20, 30, 40, 50, 60];
const LAS_DOS = [25, 50];

/** Un árbol pequeño con dos escrituras por delante, en el que se puede ir la luz en cualquier momento. */
export const conCortes = (quitadas: readonly Regla[]): ConfiguracionDeAlmacen => ({
  ...base,
  quitadas,
  marcos: 3,
  controlCada: 2,
  cortes: 1,
  previas: GUARDADAS,
  pedidos: [...LAS_DOS.map(pon), lee(10), lee(25), lee(50)],
});

/** Lo mismo en un LSM que está a punto de llenar la memoria y de fundir. */
export const conCortesEnLsm = (quitadas: readonly Regla[]): ConfiguracionDeAlmacen => ({
  ...base,
  motor: 'lsm',
  quitadas,
  forma: { ...FORMA, enMemoria: 2, porTabla: 2 },
  cortes: 1,
  previas: [10, 20, 30, 40, 50, 60],
  pedidos: [pon(25), borra(50), pon(30), pon(10), lee(25), lee(50), lee(20)],
});

const seVaLaLuz: EscenaDeAlmacen = {
  id: 'se-va-la-luz',
  titulo: 'Se va la luz',
  invitacion:
    'Dos escrituras y, después, un punto de control que pasa las páginas al disco. Corta la luz cuando quieras: entre dos pasos o a mitad de escribir una página. Luego vuelve a encender.',
  configuracion: conCortes([]),
  horizonte: 30,
  fotogramas: [0, 3, 4, 8, 9],
  prediccion: {
    pregunta: '¿Hay algún momento en el que un corte se lleve algo que ya se había confirmado?',
    opciones: [
      'Sí, si pilla una página a medio escribir',
      'Sí, si el cambio todavía está solo en memoria',
      'No, da igual cuándo se corte',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const malas = finales.filter(({ estado }) => !seCumple(NADA_SE_PIERDE, estado));
      if (malas.length === 0) return 2;
      return malas.some(
        ({ estado: { datos } }) => datos.clase === 'arbol' && Object.values(datos.disco).includes(null),
      )
        ? 0
        : 1;
    },
    explicacion: (finales) => {
      const cortadas = finales.filter(({ estado }) => estado.cortes > 0);
      const sinAlguna = cortadas.filter(({ estado }) =>
        LAS_DOS.some((clave) => (buscarCelda(estado.confirmadas, clave)?.version ?? 0) <= GUARDADAS.length),
      );
      return `Hay ${cuantos(finales.length, 'final', 'finales')} posibles, contando el de no cortar, y en todos se encuentran las claves que se habían confirmado. Antes de contestar, el cambio ya está en el registro, así que se puede rehacer. Si se rompe una página, su copia entera también está allí. Lo que sí se puede perder es una escritura a la que nadie había contestado: pasa en ${numero(sinAlguna.length)} de esos finales.`;
    },
  },
};

/* ── 7 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const aMediaPagina = (quitadas: readonly Regla[]): ConfiguracionDeAlmacen => ({
  ...base,
  quitadas,
  controlCada: 1,
  previas: [10, 20, 30, 40, 50, 60],
  pedidos: [pon(20), lee(10)],
  guion: [{ tras: 4, accion: { tipo: 'cortar-la-luz', aMedias: true } }],
});

/** Las que se confirmaron y ya no se encuentran. */
const perdidas = (estado: EstadoDeAlmacen): readonly number[] =>
  estado.confirmadas
    .filter(({ clave, borra: borrada }) => !borrada && visible(estado, clave) === null)
    .map(({ clave }) => clave);

const mediaPagina: EscenaDeAlmacen = {
  id: 'media-pagina',
  titulo: 'A mitad de una página',
  invitacion:
    'Un cliente cambia la clave 20. Cuando la página está pasando al disco, se va la luz: media página es nueva y media es vieja. A la izquierda, el registro solo guardaba el cambio; a la derecha, la página entera.',
  configuracion: aMediaPagina(['guardar-la-pagina-entera']),
  comparar: {
    rotulos: ['Apunta el cambio', 'Apunta la página entera'],
    configuracion: aMediaPagina([]),
  },
  horizonte: 20,
  fotogramas: [0, 3, 4, 5, 7],
  prediccion: {
    pregunta: '¿Qué se pierde si el registro solo guardaba el cambio?',
    opciones: [
      'Nada: se repite el cambio y ya está',
      'La clave 20, que era la que se estaba escribiendo',
      'Todas las claves de esa página, también las de hace tiempo',
    ],
    segun: 'las-dos-historias',
    correcta: ([cambio]) => {
      const faltan = perdidas(cambio.estado);
      return faltan.length === 0 ? 0 : faltan.length === 1 ? 1 : 2;
    },
    explicacion: ([cambio, entera]) =>
      `Desaparecen ${cuantos(perdidas(cambio.estado).length, 'clave')}, y todas se habían confirmado antes. El apunte dice «pon la 20», pero no hay página sana en la que ponerla. Con la página entera en el registro ${perdidas(entera.estado).length === 0 ? 'no se pierde ninguna' : 'también se pierden'}: se copia encima de la rota y se sigue. PostgreSQL hace esto mismo la primera vez que cambia una página después de cada punto de control.`,
  },
};

/* ── 8 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const PRIMERA = 20;
const SEGUNDA = 30;

/**
 * Dos escrituras en la misma página, con un corte después de cada una. La primera pasa al disco antes de que le
 * llegue el turno a su apunte. `pasos` es lo que tarda en confirmarse la segunda.
 */
const conDosCortes = (quitadas: readonly Regla[], pasos: number): ConfiguracionDeAlmacen => ({
  ...base,
  quitadas,
  controlCada: 0,
  previas: [10, PRIMERA, SEGUNDA],
  pedidos: [pon(PRIMERA), pon(SEGUNDA), lee(SEGUNDA)],
  guion: [
    { tras: 2, accion: { tipo: 'escribir-pagina', pagina: RAIZ } },
    { tras: 0, accion: { tipo: 'cortar-la-luz', aMedias: false } },
    { tras: 0, accion: { tipo: 'encender' } },
    { tras: pasos, accion: { tipo: 'cortar-la-luz', aMedias: false } },
  ],
});

/** El número del último cambio que lleva la página en el disco. */
const numeroEnElDisco = ({ datos }: EstadoDeAlmacen): number =>
  datos.clase === 'arbol' ? (datos.disco[RAIZ]?.lsn ?? 0) : 0;

const registroDelante: EscenaDeAlmacen = {
  id: 'el-registro-va-delante',
  titulo: 'El registro va delante',
  invitacion:
    'La clave 20 cambia en memoria, la página pasa al disco y se va la luz. Al volver se guarda la 30, se contesta al cliente y la luz se va otra vez. A la izquierda, la página fue al disco sin esperar a su apunte. A la derecha, el apunte fue delante.',
  configuracion: conDosCortes(['apuntar-antes-de-escribir-la-pagina'], 3),
  comparar: {
    rotulos: ['Primero la página', 'Primero el apunte'],
    configuracion: conDosCortes([], 4),
  },
  horizonte: 20,
  fotogramas: [0, 3, 5, 8, 11, 13],
  prediccion: {
    pregunta: '¿Qué se lee al final de la clave 30 si la primera página no esperó a su apunte?',
    opciones: [
      'Lo que se guardó: su apunte sí llegó al registro',
      'Lo de antes, aunque al cliente se le dijo que estaba guardado',
      'Nada: la clave ha desaparecido',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const lee30 = visible(estado, SEGUNDA);
      if (lee30 === null) return 2;
      return lee30 === buscarCelda(estado.confirmadas, SEGUNDA)?.version ? 0 : 1;
    },
    explicacion: ([sin, con]) =>
      `Se lee la versión ${numero(visible(sin.estado, SEGUNDA) ?? 0)}, y se había confirmado la ${numero(buscarCelda(sin.estado.confirmadas, SEGUNDA)?.version ?? 0)}. Cada cambio lleva un número, y cada página guarda el del último que tiene. El ${numero(numeroEnElDisco(sin.estado))} llegó al disco con la página y sin apunte. Al volver la luz, el registro no sabía que ya se había usado y se lo dio también al cambio de la 30. Tras el segundo corte, la página parecía tenerlo ya y no se repitió. ${visible(con.estado, SEGUNDA) === buscarCelda(con.estado.confirmadas, SEGUNDA)?.version ? 'Si el apunte va delante, ese número no se da dos veces y la 30 vuelve.' : 'Con el apunte delante tampoco vuelve.'}`,
  },
};

/* ── 9 ─────────────────────────────────────────────────────────────────────────────────────────────── */

const CLAVES = 400;

const llegando = (claves: readonly number[]): ConfiguracionDeAlmacen => ({
  ...base,
  medidas: DE_VERDAD,
  marcos: 64,
  controlCada: 0,
  deUnaVez: 20,
  pedidos: claves.map(pon),
});

/** Qué parte de las hojas está ocupada. */
export function llenado(estado: EstadoDeAlmacen): readonly [number, number] {
  const { datos, escena } = estado;
  if (datos.clase === 'lsm') return [0, 0];
  const hojas = hojasDe(datos);
  return [
    hojas.reduce((suma, { hoja }) => suma + hoja.celdas.length, 0),
    hojas.length * capacidadesDe(escena.medidas).porHoja,
  ];
}

const clavesEnOrden: EscenaDeAlmacen = {
  id: 'claves-en-orden',
  titulo: 'Claves que llegan en orden',
  invitacion:
    'Las mismas 400 claves en dos árboles con páginas de 4096 bytes. En uno llegan de menor a mayor, como los números de pedido. En el otro llegan revueltas. Mira cuántas hojas hacen falta.',
  configuracion: llegando(hasta(CLAVES)),
  comparar: { rotulos: ['En orden', 'Revueltas'], configuracion: llegando(revueltas(CLAVES, 9)) },
  horizonte: 25,
  fotogramas: [0, 3, 10, 20],
  prediccion: {
    pregunta: '¿Cómo de llenas quedan las hojas cuando las claves llegan en orden?',
    opciones: ['Casi llenas del todo', 'A la mitad', 'Igual que cuando llegan revueltas'],
    segun: 'las-dos-historias',
    correcta: ([orden, azar]) => {
      const [[hay, caben], [hayAzar, cabenAzar]] = [llenado(orden.estado), llenado(azar.estado)];
      if (hay / caben > 0.85) return 0;
      return Math.abs(hay / caben - hayAzar / cabenAzar) < 0.08 ? 2 : 1;
    },
    explicacion: ([orden, azar]) =>
      `Al ${porcentaje(...llenado(orden.estado))}, y al ${porcentaje(...llenado(azar.estado))} si llegan revueltas. Una hoja llena se parte por la mitad, y como las siguientes son todas mayores, en la mitad de la izquierda no vuelve a entrar ninguna. Muchos motores lo saben: si la que no cabe va al final de todo, dejan la hoja llena y empiezan otra.`,
  },
};

/* ── 10 ────────────────────────────────────────────────────────────────────────────────────────────── */

/** De cada veinte peticiones, once guardan una clave, cinco buscan una, tres leen diez seguidas y una borra. */
const mezcladas = (cuantas: number, maxima: number, semilla: number): readonly Operacion[] =>
  hasta(cuantas).map((vez) => {
    const clave = sortearEntero(semilla, `clave-${vez}`, 1, maxima);
    const suerte = sortearEntero(semilla, `que-${vez}`, 1, 20);
    if (suerte <= 11) return pon(clave);
    if (suerte <= 16) return lee(clave);
    return suerte <= 19 ? { tipo: 'recorre', clave, hasta: clave + 9 } : borra(clave);
  });

const larga: ConfiguracionDeAlmacen = {
  ...base,
  medidas: DE_VERDAD,
  deUnaVez: 40,
  marcos: 6,
  controlCada: 160,
  forma: { ...FORMA, enMemoria: 40, porTabla: 40, porPagina: 40 },
  previas: revueltas(480, 13),
  pedidos: mezcladas(600, 480, 21),
};

const CUENTAS = ['escritura', 'lectura', 'espacio'] as const;

const tresCuentas: EscenaDeAlmacen = {
  id: 'las-tres-cuentas',
  titulo: 'Las tres cuentas',
  invitacion:
    'Las mismas 600 peticiones en un árbol y en un LSM con páginas de 4096 bytes: guardar, borrar, buscar una clave y leer diez seguidas. Mira las tres cuentas: lo que se escribe por cada byte del cliente, lo que se lee por consulta y lo que se ocupa.',
  configuracion: larga,
  comparar: { rotulos: ['Árbol B+', 'LSM'], configuracion: { ...larga, motor: 'lsm' } },
  horizonte: 120,
  fotogramas: [0, 6, 8, 16],
  prediccion: {
    pregunta: '¿Cuál de los dos gasta menos en las tres cuentas a la vez?',
    opciones: ['El árbol', 'El LSM', 'Ninguno: cada uno gana en alguna'],
    segun: 'las-dos-historias',
    correcta: ([arbol, lsm]) => {
      const [uno, otro] = [amplificaciones(arbol.estado), amplificaciones(lsm.estado)];
      const gana = CUENTAS.filter((cuenta) => (uno[cuenta] ?? 0) < (otro[cuenta] ?? 0)).length;
      return gana === CUENTAS.length ? 0 : gana === 0 ? 1 : 2;
    },
    explicacion: ([arbol, lsm]) => {
      const [uno, otro] = [amplificaciones(arbol.estado), amplificaciones(lsm.estado)];
      const dos = (cuenta: (typeof CUENTAS)[number]): string =>
        `${numero(uno[cuenta] ?? 0, 1)} el árbol y ${numero(otro[cuenta] ?? 0, 1)} el LSM`;
      return `Bytes escritos por cada byte del cliente: ${dos('escritura')}. Páginas leídas por consulta: ${dos('lectura')}. Bytes ocupados por cada byte que vale: ${dos('espacio')}. Al árbol le cuesta escribir, porque cambia una página entera por cada clave. Y no todo lo que ocupa son páginas: el ${porcentaje(bytesDelRegistro(arbol.estado), bytesEnDisco(arbol.estado))} es el registro, con sus copias enteras. Al LSM le cuesta leer diez claves seguidas: los filtros no ayudan, y hay que mirar en todos los niveles.`;
    },
  },
};

/* ── 11 ────────────────────────────────────────────────────────────────────────────────────────────── */

const enMarcha: ConfiguracionDeAlmacen = {
  ...base,
  previas: revueltas(24, 4),
  pedidos: [pon(5), lee(17), borra(9), pon(25)],
};

const libre: EscenaDeAlmacen = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Un árbol y un LSM con las mismas 24 claves. Pide lo que quieras a los dos, corta la luz y mira qué hace cada uno al volver.',
  configuracion: enMarcha,
  comparar: { rotulos: ['Árbol B+', 'LSM'], configuracion: { ...enMarcha, motor: 'lsm' } },
  horizonte: 40,
  fotogramas: [0],
};

export const escenariosDeAlmacen: readonly [EscenaDeAlmacen, ...EscenaDeAlmacen[]] = [
  unByte,
  apuntarAhora,
  fundirNiveles,
  dondeEsta,
  borrarEsEscribir,
  seVaLaLuz,
  mediaPagina,
  registroDelante,
  clavesEnOrden,
  tresCuentas,
  libre,
];
