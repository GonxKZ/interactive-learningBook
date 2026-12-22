/** Las escenas de la mesa. Los números de cada una están elegidos para que quepa entera en la pantalla. */
import type { Escenario, Final, Mesa } from '../../nucleo/motor.ts';
import { enMilisegundos } from './carga/narrar.ts';
import type { ConfiguracionDeCarga, EstadoDeCarga } from './carga/tipos.ts';
import { saldo } from './compra/motor.ts';
import type { ConfiguracionDeCompra, EstadoDeCompra } from './compra/tipos.ts';
import { SERVICIOS } from './compra/tipos.ts';
import type { AccionDeFallos, ConfiguracionDeFallos, EstadoDeFallos, SucesoDeFallos } from './tipos.ts';

type Escena = Escenario<ConfiguracionDeFallos, EstadoDeFallos, AccionDeFallos>;

const UNA_COMPRA: ConfiguracionDeCompra = {
  modo: 'compra',
  reparto: 'orquestacion',
  claves: true,
  recuerdaAnuladas: true,
  intentos: 2,
  rechazan: [],
  apagados: [],
  percances: { perdidos: 0, duplicados: 0, prisas: 0 },
  piloto: { pierde: [], duplica: [], retrasa: [] },
  precio: 40,
  viajeMs: 40,
  plazoMs: 1000,
};

const UNA_TIENDA: ConfiguracionDeCarga = {
  modo: 'carga',
  semilla: 3,
  llegadas: {},
  destinos: {
    pagos: { puestos: 2, mediaMs: 40, reparto: 'fijo', cola: null, miraElPlazo: false },
    catalogo: { puestos: 4, mediaMs: 10, reparto: 'fijo', cola: null, miraElPlazo: false },
  },
  hilos: null,
  compartimentos: null,
  plazoMs: 200,
  reintentos: { maximo: 0, esperaMs: 0, crece: false, topeMs: 0, alAzar: false },
  plomos: null,
  averias: [],
  lentitud: 5,
  tramoMs: 100,
};

/** Los finales de una escena son todos de la misma mitad; de la otra no hay nada que contar. */
const enCompra = ({ estado }: Final<EstadoDeFallos>, contar: (estado: EstadoDeCompra) => number): number =>
  estado.modo === 'compra' ? contar(estado) : 0;
const enCarga = ({ estado }: Final<EstadoDeFallos>, contar: (estado: EstadoDeCarga) => number): number =>
  estado.modo === 'carga' ? contar(estado) : 0;

const cobros = (final: Final<EstadoDeFallos>): number =>
  enCompra(final, ({ servicios }) => servicios.pagos.hechas);
const devoluciones = (final: Final<EstadoDeFallos>): number =>
  enCompra(final, ({ servicios }) => servicios.pagos.compensadas);
const mensajes = (final: Final<EstadoDeFallos>): number =>
  enCompra(final, ({ copias }) => Object.values(copias).reduce((suma, cuantos) => suma + cuantos, 0));
const estaAMedias = (final: Final<EstadoDeFallos>): boolean =>
  enCompra(final, (estado) => {
    const hechos = SERVICIOS.filter((servicio) => saldo(estado, servicio) === 1).length;
    const vacios = SERVICIOS.filter((servicio) => saldo(estado, servicio) === 0).length;
    return hechos === SERVICIOS.length || vacios === SERVICIOS.length ? 0 : 1;
  }) === 1;
const cobradaYAnulada = ({ estado }: Final<EstadoDeFallos>): boolean =>
  estado.modo === 'compra' && estado.fase === 'anulada' && saldo(estado, 'pagos') > 0;

const compras = (final: Final<EstadoDeFallos>): EstadoDeCarga['cuentas']['compra'] | null =>
  final.estado.modo === 'carga' ? final.estado.cuentas.compra : null;
const servidas = (final: Final<EstadoDeFallos>): number => compras(final)?.servidas ?? 0;
const fallidas = (final: Final<EstadoDeFallos>): number => compras(final)?.fallidas ?? 0;
const llegadas = (final: Final<EstadoDeFallos>): number => compras(final)?.llegadas ?? 0;
const peorConsulta = (final: Final<EstadoDeFallos>): number =>
  enCarga(final, ({ cuentas }) => cuentas.consulta.esperaMayor);
/** Los encargos que pagos ha terminado, tuvieran o no a alguien esperando. Cada uno es un cobro. */
const cobrosDePagos = (final: Final<EstadoDeFallos>): number =>
  enCarga(final, ({ trabajos }) => trabajos.pagos.hechos);
/** Qué parte del trabajo de pagos fue para llamadas que ya no esperaba nadie, en tanto por ciento. */
const tirado = (final: Final<EstadoDeFallos>): number =>
  enCarga(final, ({ trabajos: { pagos } }) =>
    pagos.trabajo === 0 ? 0 : Math.round((100 * pagos.trabajoTirado) / pagos.trabajo),
  );

const loHechoYDeshecho = ({ estado }: Final<EstadoDeFallos>): string =>
  estado.modo === 'compra'
    ? SERVICIOS.map((servicio) => estado.servicios[servicio])
        .map(({ hechas, compensadas }) => `${hechas}-${compensadas}`)
        .join(' ')
    : '';

/** Una historia por cada manera de acabar, mirando solo lo que ha hecho y deshecho cada servicio. */
const manerasDeAcabar = (finales: readonly Final<EstadoDeFallos>[]): readonly Final<EstadoDeFallos>[] => [
  ...new Map(finales.map((final) => [loHechoYDeshecho(final), final])).values(),
];

const enPalabras = (cuantos: number, uno = 'uno'): string => (cuantos === 1 ? uno : `${cuantos}`);

/** Dónde está la mayor de dos cantidades: 0 si son iguales, 1 si la primera, 2 si la segunda. */
const cualEsMayor = (una: number, otra: number): number => (una === otra ? 0 : una > otra ? 1 : 2);

const DESHACER_LO_HECHO: Escena = {
  id: 'deshacer-lo-hecho',
  titulo: 'Deshacer lo hecho',
  invitacion:
    'Una compra pasa por cuatro servicios, y cada uno tiene sus propios datos. El último dirá que no. Sigue la cuenta del cliente mientras se deshace lo anterior.',
  configuracion: { ...UNA_COMPRA, rechazan: ['envios'] },
  horizonte: 20,
  fotogramas: [0, 6, 8, 10, 15],
  prediccion: {
    pregunta: '¿Qué verá el cliente en su cuenta cuando se anule una compra que ya estaba cobrada?',
    opciones: ['Nada, como si no hubiera comprado', 'Un cobro', 'Un cobro y una devolución'],
    segun: 'esta-historia',
    correcta: ([final]) => (cobros(final) === 0 ? 0 : devoluciones(final) === 0 ? 1 : 2),
    explicacion: ([final]) =>
      `En la cuenta quedan ${cobros(final) + devoluciones(final)} movimientos: el cobro y la devolución. ` +
      'Ninguna transacción abarca a los cuatro servicios, así que lo que hizo cada uno se vio desde el primer momento y no se puede borrar. ' +
      'Compensar es hacer otra cosa que lo contrarresta. Por eso hay pasos, como mandar un correo, que no se pueden compensar.',
  },
};

const RESPUESTA_PERDIDA = {
  percances: { perdidos: 1, duplicados: 0, prisas: 0 },
  piloto: { pierde: ['hecho-pagos-1'], duplica: [], retrasa: [] },
};

const COBRAR_DOS_VECES: Escena = {
  id: 'cobrar-dos-veces',
  titulo: 'Cobrar dos veces',
  invitacion:
    'Pagos cobra y contesta, pero la respuesta se pierde. El coordinador no tiene forma de distinguirlo de un cobro que no se hizo, y lo vuelve a pedir.',
  configuracion: { ...UNA_COMPRA, ...RESPUESTA_PERDIDA, claves: false, recuerdaAnuladas: false },
  comparar: {
    rotulos: ['Sin clave', 'Con clave'],
    configuracion: { ...UNA_COMPRA, ...RESPUESTA_PERDIDA, recuerdaAnuladas: false },
  },
  horizonte: 20,
  fotogramas: [0, 6, 7, 8, 9, 12],
  prediccion: {
    pregunta: '¿Cuántas veces le cobran al cliente?',
    opciones: [
      'Una vez en las dos historias',
      'Dos veces sin la clave y una con ella',
      'Dos veces en las dos historias',
    ],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => (cobros(sin) <= 1 ? 0 : cobros(con) <= 1 ? 1 : 2),
    explicacion: ([sin, con]) =>
      `Sin la clave hay ${cobros(sin)} cobros; con ella, ${cobros(con)}. ` +
      'En las dos se pierde el mismo mensaje y se pide lo mismo dos veces. Lo que cambia es que, con la clave, pagos reconoce la compra y repite la respuesta en vez de repetir el cobro. ' +
      'No reintentar tampoco sirve: a veces la que se pierde es la petición, y entonces no se cobraría nunca.',
  },
};

const ORDEN_TARDIA = {
  intentos: 1,
  percances: { perdidos: 0, duplicados: 0, prisas: 1 },
  piloto: { pierde: [], duplica: [], retrasa: ['haz-pagos-1'] },
};

const LA_ORDEN_QUE_LLEGA_TARDE: Escena = {
  id: 'la-orden-que-llega-tarde',
  titulo: 'La orden que llega tarde',
  invitacion:
    'El coordinador se cansa de esperar a pagos y anula la compra, pero la petición no se había perdido: iba despacio. Elige tú qué mensaje llega antes.',
  configuracion: { ...UNA_COMPRA, ...ORDEN_TARDIA, recuerdaAnuladas: false },
  comparar: {
    rotulos: ['Pagos no apunta lo que anula', 'Pagos lo apunta'],
    configuracion: { ...UNA_COMPRA, ...ORDEN_TARDIA },
  },
  horizonte: 24,
  fotogramas: [0, 5, 6, 7, 12],
  prediccion: {
    pregunta:
      '¿Puede acabar la compra anulada y el cliente con el cobro, si pagos usa claves y nunca cobra dos veces?',
    opciones: ['No, la clave lo impide', 'Sí, si la petición llega después de su anulación'],
    segun: 'todas-las-historias',
    correcta: (finales) => (finales.some(cobradaYAnulada) ? 1 : 0),
    explicacion: (finales) =>
      `El libro ha seguido todos los órdenes de llegada, y en ${enPalabras(finales.filter(cobradaYAnulada).length)} de los ${finales.length} finales distintos la compra está anulada y cobrada. ` +
      'Cuando llega la anulación, pagos no tiene nada que anular y contesta que ya está. Después llega la petición, su clave es nueva, y cobra. ' +
      'La protección que falta es otra: apuntar la anulación aunque no hubiera nada que anular.',
  },
};

const PASE_LO_QUE_PASE: Escena = {
  id: 'pase-lo-que-pase',
  titulo: 'Pase lo que pase',
  invitacion:
    'Con las dos protecciones puestas, rompe lo que quieras: pierde un mensaje, repite otro y decide el orden en que llegan. Intenta que la compra se quede a medias.',
  configuracion: {
    ...UNA_COMPRA,
    intentos: 1,
    percances: { perdidos: 1, duplicados: 1, prisas: 0 },
    piloto: { pierde: ['hecho-pagos-1'], duplica: ['deshaz-almacen-1'], retrasa: [] },
  },
  horizonte: 40,
  fotogramas: [0, 7, 8, 11, 16],
  prediccion: {
    pregunta:
      '¿En cuántas historias queda algo a medias, si un mensaje cualquiera se pierde y otro llega dos veces?',
    opciones: ['En ninguna', 'En alguna, si coinciden mal', 'En casi todas'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const malas = finales.filter(estaAMedias).length;
      return malas === 0 ? 0 : malas * 2 < finales.length ? 1 : 2;
    },
    explicacion: (finales) => {
      const maneras = manerasDeAcabar(finales);
      const malas = maneras.filter(estaAMedias).length;
      const enteras = maneras.filter(
        (final) => !estaAMedias(final) && enCompra(final, (estado) => saldo(estado, 'envios')) === 1,
      ).length;
      return (
        `El libro ha recorrido todas las historias que caben aquí. Por lo que ha hecho y deshecho cada servicio, solo hay ${maneras.length} maneras de acabar: ` +
        `en ${enPalabras(enteras, 'una')} la compra está entera y en ${enPalabras(maneras.length - enteras - malas, 'una')} no queda nada de ella, según hasta qué paso llegó antes de dar la vuelta. A medias quedan ${malas}. ` +
        'Unas pruebas al azar habrían mirado unas cuantas historias. Con un sistema pequeño se pueden mirar todas, y solo entonces se puede decir «nunca».'
      );
    },
  },
};

const NADIE_MANDA: Escena = {
  id: 'nadie-manda',
  titulo: 'Nadie manda',
  invitacion:
    'La misma compra, organizada de dos maneras. En una, un coordinador da las órdenes. En la otra, cada servicio hace su parte cuando se entera de que el anterior ha acabado.',
  configuracion: UNA_COMPRA,
  comparar: {
    rotulos: ['Con coordinador', 'Sin coordinador'],
    configuracion: { ...UNA_COMPRA, reparto: 'coreografia' },
  },
  horizonte: 20,
  fotogramas: [0, 2, 5, 9],
  prediccion: {
    pregunta: '¿Con cuál hacen falta más mensajes para la misma compra?',
    opciones: ['Hacen falta los mismos', 'Con coordinador', 'Sin coordinador'],
    segun: 'las-dos-historias',
    correcta: ([dirigida, suelta]) => cualEsMayor(mensajes(dirigida), mensajes(suelta)),
    explicacion: ([dirigida, suelta]) =>
      `Con coordinador hacen falta ${mensajes(dirigida)}, porque cada orden tiene su respuesta; sin él, ${mensajes(suelta)}. ` +
      'A cambio, el coordinador puede decir en cualquier momento por dónde va la compra. Sin él, esa información está repartida entre los cuatro servicios y nadie la tiene entera.',
  },
};

const DEMASIADOS: ConfiguracionDeCarga = {
  ...UNA_TIENDA,
  llegadas: { compra: { cadaMs: 14, reparto: 'fijo', cuantas: 60 } },
};

const LA_COLA_QUE_NO_PARA_DE_CRECER: Escena = {
  id: 'la-cola-que-no-para-de-crecer',
  titulo: 'La cola que no para de crecer',
  invitacion:
    'Pagos puede con 50 compras por segundo y le llegan 71. Una tienda pone a todas en la cola. La otra deja esperar a cuatro y a las demás les dice que no.',
  configuracion: DEMASIADOS,
  comparar: {
    rotulos: ['Cola sin límite', 'Cola de cuatro'],
    configuracion: {
      ...DEMASIADOS,
      destinos: { ...DEMASIADOS.destinos, pagos: { ...DEMASIADOS.destinos.pagos, cola: 4 } },
    },
  },
  horizonte: 180,
  fotogramas: [0, 20, 50, 90, 104],
  prediccion: {
    pregunta: '¿Qué tienda atiende a más clientes, si ninguno espera más de 200 ms?',
    opciones: ['Las dos a los mismos', 'La que no rechaza a nadie', 'La que rechaza a los que no caben'],
    segun: 'las-dos-historias',
    correcta: ([infinita, corta]) => cualEsMayor(servidas(infinita), servidas(corta)),
    explicacion: ([infinita, corta]) =>
      `La que rechaza atiende a ${servidas(corta)} de ${llegadas(corta)}; la que no, a ${servidas(infinita)}. ` +
      `Cuando la cola es tan larga que esperar cuesta más de 200 ms, pagos trabaja sin parar en compras que ya no espera nadie: el ${tirado(infinita)} % de su trabajo se tira. ` +
      'Decir que no a tiempo deja sitio para atender bien a los demás.',
  },
};

const UN_CORTE: ConfiguracionDeCarga = {
  ...UNA_TIENDA,
  llegadas: { compra: { cadaMs: 25, reparto: 'fijo', cuantas: 36 } },
  averias: [
    { destino: 'pagos', enMs: 200, salud: 'apagado' },
    { destino: 'pagos', enMs: 500, salud: 'bien' },
  ],
  reintentos: { maximo: 3, esperaMs: 0, crece: false, topeMs: 0, alAzar: false },
};

const LA_AVALANCHA_DE_REINTENTOS: Escena = {
  id: 'la-avalancha-de-reintentos',
  titulo: 'La avalancha de reintentos',
  invitacion:
    'Pagos puede con 50 compras por segundo y le llegan 40: le sobra sitio. Se apaga 300 ms y vuelve como nuevo. Mira qué hace la cola cuando ya ha vuelto.',
  configuracion: UN_CORTE,
  comparar: {
    rotulos: ['Reintenta en el acto', 'Espera cada vez más'],
    configuracion: {
      ...UN_CORTE,
      reintentos: { maximo: 3, esperaMs: 200, crece: true, topeMs: 1600, alAzar: true },
    },
  },
  horizonte: 260,
  fotogramas: [0, 20, 60, 120, 200],
  prediccion: {
    pregunta: '¿Qué tienda acaba atendiendo a todos, si las dos insisten hasta tres veces?',
    opciones: ['Ninguna', 'Solo la que reintenta en el acto', 'Solo la que espera cada vez más', 'Las dos'],
    segun: 'las-dos-historias',
    correcta: ([enElActo, esperando]) =>
      (fallidas(enElActo) === 0 ? 1 : 0) + (fallidas(esperando) === 0 ? 2 : 0),
    explicacion: ([enElActo, esperando]) =>
      `La que reintenta en el acto deja sin respuesta a ${fallidas(enElActo)} de ${llegadas(enElActo)}; la que espera, a ${fallidas(esperando)}. ` +
      `Cada plazo que vence mete otra copia en la cola, la cola retrasa a las demás y vencen más plazos. Pagos está sano y trabaja sin parar, pero el ${tirado(enElActo)} % de lo que hace es para copias que ya no espera nadie. ` +
      `Como aquí no guarda la clave de cada compra, cada copia que acaba es otro cobro: ${cobrosDePagos(enElActo)} para ${llegadas(enElActo)} compras, y ${cobrosDePagos(esperando)} en la que espera. ` +
      'La avería duró 300 ms; lo que sigue lo mantienen los propios reintentos.',
  },
};

const PAGOS_NO_CONTESTA: ConfiguracionDeCarga = {
  ...UNA_TIENDA,
  hilos: 8,
  llegadas: {
    compra: { cadaMs: 40, reparto: 'fijo', cuantas: 35 },
    consulta: { cadaMs: 30, reparto: 'fijo', cuantas: 47 },
  },
  averias: [
    { destino: 'pagos', enMs: 200, salud: 'apagado' },
    { destino: 'pagos', enMs: 900, salud: 'bien' },
  ],
  reintentos: { maximo: 2, esperaMs: 50, crece: true, topeMs: 400, alAzar: false },
};

const SALTAN_LOS_PLOMOS: Escena = {
  id: 'saltan-los-plomos',
  titulo: 'Saltan los plomos',
  invitacion:
    'Pagos deja de contestar durante 700 ms. La tienda tiene ocho hilos para todo, y cada compra que espera se queda con uno. Fíjate en las consultas, que no necesitan a pagos.',
  configuracion: PAGOS_NO_CONTESTA,
  comparar: {
    rotulos: ['Sin cortacircuitos', 'Con cortacircuitos'],
    configuracion: { ...PAGOS_NO_CONTESTA, plomos: { umbral: 3, descansoMs: 300 } },
  },
  horizonte: 220,
  fotogramas: [0, 40, 80, 120, 160],
  prediccion: {
    pregunta: '¿Con cuál se cobran más compras?',
    opciones: ['Con las dos igual', 'Sin cortacircuitos', 'Con cortacircuitos'],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => cualEsMayor(servidas(sin), servidas(con)),
    explicacion: ([sin, con]) =>
      `Sin él se cobran ${servidas(sin)} compras; con él, ${servidas(con)}. El cortacircuitos no salva compras: renuncia a ellas en el acto. ` +
      `Lo que salva es todo lo demás. Una consulta tarda 10 ms, y la que peor lo pasa espera ${enMilisegundos(peorConsulta(sin))} sin él y ${enMilisegundos(peorConsulta(con))} con él, porque, en cuanto salta, los hilos dejan de quedarse esperando a un servicio que no va a contestar.`,
  },
};

const PAGOS_VA_LENTO: ConfiguracionDeCarga = {
  ...UNA_TIENDA,
  hilos: 6,
  plazoMs: 500,
  llegadas: {
    compra: { cadaMs: 40, reparto: 'fijo', cuantas: 20 },
    consulta: { cadaMs: 25, reparto: 'fijo', cuantas: 32 },
  },
  averias: [{ destino: 'pagos', enMs: 100, salud: 'lento' }],
};
/** Por encima de esto, una consulta que tarda 10 ms ha estado esperando a otra cosa. */
const CONSULTA_ATASCADA = 20_000;

const SOLO_SE_HUNDE_UN_COMPARTIMENTO: Escena = {
  id: 'solo-se-hunde-un-compartimento',
  titulo: 'Solo se hunde un compartimento',
  invitacion:
    'Un barco dividido en compartimentos no se hunde por un solo agujero. Aquí el agujero es pagos, que va cinco veces más lento, y los compartimentos son los hilos de la tienda.',
  configuracion: PAGOS_VA_LENTO,
  comparar: {
    rotulos: ['Seis hilos para todo', 'Tres para cada cosa'],
    configuracion: { ...PAGOS_VA_LENTO, compartimentos: { compra: 3, consulta: 3 } },
  },
  horizonte: 140,
  fotogramas: [0, 25, 50, 80, 105],
  prediccion: {
    pregunta: '¿En qué tienda tienen que esperar las consultas, que no pasan por pagos?',
    opciones: ['En ninguna', 'Donde los hilos son para todo', 'Donde hay tres para cada cosa', 'En las dos'],
    segun: 'las-dos-historias',
    correcta: ([juntos, aparte]) =>
      (peorConsulta(juntos) > CONSULTA_ATASCADA ? 1 : 0) + (peorConsulta(aparte) > CONSULTA_ATASCADA ? 2 : 0),
    explicacion: ([juntos, aparte]) =>
      `Con los hilos para todo, una consulta llega a tardar ${enMilisegundos(peorConsulta(juntos))}: las compras los tienen todos cogidos. Separados, ninguna pasa de ${enMilisegundos(peorConsulta(aparte))}. ` +
      `Y hay otra sorpresa: con la mitad de hilos tienen respuesta ${servidas(aparte)} compras en vez de ${servidas(juntos)}. Tres hilos solo dejan que haya tres compras en pagos a la vez, así que ninguna gasta el plazo haciendo cola allí. ` +
      `Eso no quiere decir que con los hilos para todo se cobre menos: pagos hace ${cobrosDePagos(juntos)} cobros en una tienda y ${cobrosDePagos(aparte)} en la otra, y a ${fallidas(juntos)} clientes de la primera les cobra cuando ya les han dicho que no.`,
  },
};

const LIBRE: Escena = {
  id: 'libre',
  titulo: 'Rómpelo tú',
  invitacion:
    'Una tienda con todas las protecciones y clientes que llegan al azar. Apaga pagos, ponlo lento, quítale una protección y mira cuánto tarda en notarse.',
  configuracion: {
    ...UNA_TIENDA,
    semilla: 11,
    hilos: 8,
    compartimentos: { compra: 5, consulta: 3 },
    llegadas: {
      compra: { cadaMs: 28, reparto: 'exponencial', cuantas: 45 },
      consulta: { cadaMs: 30, reparto: 'exponencial', cuantas: 45 },
    },
    destinos: {
      pagos: { puestos: 2, mediaMs: 40, reparto: 'exponencial', cola: 6, miraElPlazo: true },
      catalogo: { puestos: 4, mediaMs: 10, reparto: 'exponencial', cola: 6, miraElPlazo: true },
    },
    reintentos: { maximo: 2, esperaMs: 100, crece: true, topeMs: 800, alAzar: true },
    plomos: { umbral: 5, descansoMs: 300 },
  },
  horizonte: 280,
  fotogramas: [0, 60, 120],
};

export const ESCENAS: Mesa<
  ConfiguracionDeFallos,
  EstadoDeFallos,
  AccionDeFallos,
  SucesoDeFallos
>['escenarios'] = [
  DESHACER_LO_HECHO,
  COBRAR_DOS_VECES,
  LA_ORDEN_QUE_LLEGA_TARDE,
  PASE_LO_QUE_PASE,
  NADIE_MANDA,
  LA_COLA_QUE_NO_PARA_DE_CRECER,
  LA_AVALANCHA_DE_REINTENTOS,
  SALTAN_LOS_PLOMOS,
  SOLO_SE_HUNDE_UN_COMPARTIMENTO,
  LIBRE,
];
