import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { MARCOS_POR_BLOQUE } from './memoria.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const LIBRE = '.'.repeat(MARCOS_POR_BLOQUE);
const LLENO = 'm'.repeat(MARCOS_POR_BLOQUE);

const tocar = (region: number, paginas: number): readonly Accion[] =>
  Array.from({ length: paginas }, (_, pagina) => ({ tipo: 'tocar', region, pagina }));
const mover = (veces: number): readonly Accion[] => Array.from({ length: veces }, () => ({ tipo: 'mover' }));

const marcosDelProceso = ({ marcos }: Estado): number =>
  marcos.filter((ocupante) => ocupante?.de === 'tuya').length;
const tieneEnorme = ({ regiones }: Estado): boolean => regiones.some(({ forma }) => forma === 'enorme');

const reservar: Configuracion = {
  memoria: `${LIBRE} ${LIBRE} ${LIBRE}`,
  regiones: 2,
  politica: 'reservar',
  compacta: false,
  guion: [...tocar(0, MARCOS_POR_BLOQUE), ...tocar(1, 3)],
};

const reservarOAdelantarse: Escena = {
  id: 'reservar-o-adelantarse',
  titulo: 'Reservar o adelantarse',
  invitacion:
    'El proceso escribe en las dieciséis páginas de la región A y después en tres de la B. Compara cuántos fallos provoca y cuántos marcos acaba teniendo.',
  configuracion: reservar,
  comparar: {
    rotulos: ['Reservar y promover', 'La enorme en el primer toque'],
    configuracion: { ...reservar, politica: 'enorme-al-tocar' },
  },
  horizonte: 19,
  fotogramas: [0, 1, 16, 19],
  prediccion: {
    pregunta: '¿En cuál de las dos historias acaba el proceso ocupando más memoria?',
    opciones: [
      'En la que reserva, porque aparta dos bloques',
      'En la que entrega la página enorme en el primer toque',
      'En las dos ocupa lo mismo, porque escribe en las mismas páginas',
    ],
    segun: 'las-dos-historias',
    correcta: ([reserva, adelanto]) =>
      Math.sign(marcosDelProceso(adelanto.estado) - marcosDelProceso(reserva.estado)) === 1
        ? 1
        : marcosDelProceso(adelanto.estado) === marcosDelProceso(reserva.estado)
          ? 2
          : 0,
    explicacion: ([reserva, adelanto]) =>
      `Reservando acaba con ${marcosDelProceso(reserva.estado)} marcos y ${reserva.estado.fallos} fallos. Con la enorme en el primer toque, con ${marcosDelProceso(adelanto.estado)} marcos y ${adelanto.estado.fallos} fallos. Lo reservado y sin tocar sigue siendo del sistema, que puede recuperarlo si le hace falta.`,
  },
};

const repartida: Configuracion = {
  memoria: [
    'mm..m.m..m.mm..m',
    '.m.mm..m.mm..mm.',
    'm..m.mm.m..m.mm.',
    '..mm.m.mm.m.m..m',
    'm.m.mm..m.m..mm.',
    '.mm.m..m.m.mm..m',
  ].join(' '),
  regiones: 1,
  politica: 'enorme-al-tocar',
  compacta: false,
  guion: tocar(0, MARCOS_POR_BLOQUE),
};

const haySitioYNoCabe: Escena = {
  id: 'hay-sitio-y-no-cabe',
  titulo: 'Hay sitio y no cabe',
  invitacion:
    'En las dos memorias hay 48 marcos libres de 96. El proceso escribe en las dieciséis páginas de una región. Mira qué consigue en cada una.',
  configuracion: repartida,
  comparar: {
    rotulos: ['Huecos repartidos', 'Huecos juntos'],
    configuracion: { ...repartida, memoria: `${LLENO} ${LLENO} ${LLENO} ${LIBRE} ${LIBRE} ${LIBRE}` },
  },
  horizonte: MARCOS_POR_BLOQUE,
  fotogramas: [0, 1, MARCOS_POR_BLOQUE],
  prediccion: {
    pregunta: '¿Cuántos fallos de página provoca el proceso en cada memoria?',
    opciones: [
      'Uno en las dos, porque sobran marcos para una página enorme',
      'Dieciséis en las dos',
      'Dieciséis con los huecos repartidos y uno con los huecos juntos',
    ],
    segun: 'las-dos-historias',
    correcta: ([repartidos, juntos]) =>
      repartidos.estado.fallos === juntos.estado.fallos ? (juntos.estado.fallos === 1 ? 0 : 1) : 2,
    explicacion: ([repartidos, juntos]) =>
      `Con los huecos repartidos hay ${repartidos.estado.fallos} fallos, uno por página, porque ningún bloque está libre entero. Con los huecos juntos basta con ${juntos.estado.fallos}. Contar marcos libres no dice si cabe una página enorme.`,
  },
};

const compactar: Escena = {
  id: 'compactar',
  titulo: 'Hacer sitio moviendo páginas',
  invitacion:
    'Ningún bloque está libre entero. La compactación busca por abajo páginas que mover y por arriba huecos donde ponerlas. Sigue cada copia hasta que el proceso consiga su página enorme.',
  configuracion: {
    memoria: ['m..m...m..m..m..', '.m.mm..m.mm..mm.', 'm..m.mm.m..m.mm.', '..mm.m.mm.m.m..m'].join(' '),
    regiones: 1,
    politica: 'enorme-al-tocar',
    compacta: false,
    guion: [...mover(5), ...tocar(0, 1)],
  },
  horizonte: 6,
  fotogramas: [0, 1, 5, 6],
  prediccion: {
    pregunta: '¿Cuántas páginas hay que copiar para que quede libre un bloque de dieciséis marcos?',
    opciones: [
      'Las cinco que hay en el primer bloque',
      'Dieciséis, las de un bloque',
      'Las veintinueve que hay en toda la memoria',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      tieneEnorme(estado) && estado.copias < MARCOS_POR_BLOQUE
        ? 0
        : estado.copias === MARCOS_POR_BLOQUE
          ? 1
          : 2,
    explicacion: ([{ estado }]) =>
      `Bastan ${estado.copias}. Lo que cuesta vaciar un bloque son las páginas que tiene dentro, y no su tamaño. Por eso compactar sale barato en una memoria casi vacía y muy caro en una casi llena.`,
  },
};

const conFijas: Configuracion = {
  memoria: ['m..f..m.........', '..m....f...m....', 'm....f....m.....', '....m....f.....m'].join(' '),
  regiones: 1,
  politica: 'enorme-al-tocar',
  compacta: false,
  guion: [...mover(7), ...tocar(0, 1)],
};

const unaPaginaQueNoSeMueve: Escena = {
  id: 'una-pagina-que-no-se-mueve',
  titulo: 'Una página que no se mueve',
  invitacion:
    'Las dos memorias tienen las mismas páginas, ocho que se pueden mover y cuatro del sistema operativo que no. Solo cambia dónde están las cuatro. Compacta las dos y mira cuántos bloques quedan enteros.',
  configuracion: conFijas,
  comparar: {
    rotulos: ['Una fija en cada bloque', 'Las cuatro fijas en el último'],
    configuracion: {
      ...conFijas,
      memoria: ['m.....m.........', '..m........m....', 'm.........m.....', 'ffffm..........m'].join(' '),
    },
  },
  horizonte: 8,
  fotogramas: [0, 7, 8],
  prediccion: {
    pregunta: '¿En qué memoria consigue el proceso una página enorme después de compactar?',
    opciones: [
      'En las dos, porque solo hay doce marcos ocupados de 64',
      'Solo con una página fija en cada bloque',
      'Solo con las cuatro fijas en el último',
      'En ninguna',
    ],
    segun: 'las-dos-historias',
    correcta: ([repartidas, juntas]) => {
      const con = [tieneEnorme(repartidas.estado), tieneEnorme(juntas.estado)];
      if (con.every(Boolean)) return 0;
      if (!con.some(Boolean)) return 3;
      return con[0] === true ? 1 : 2;
    },
    explicacion: ([repartidas, juntas]) =>
      `Con una fija en cada bloque, después de ${repartidas.estado.copias} copias no queda ninguno entero, y la compactación ha trabajado para nada. Con las cuatro juntas bastaron ${juntas.estado.copias} copias para dejar bloques enteros. Por eso Linux procura poner las páginas que no se mueven en los mismos bloques.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Seis bloques vacíos. Coloca páginas de otro proceso o del sistema operativo donde quieras, compacta, toca y suelta páginas, y cambia la manera de atender los fallos.',
  configuracion: {
    memoria: Array.from({ length: 6 }, () => LIBRE).join(' '),
    regiones: 3,
    politica: 'enorme-al-tocar',
    compacta: false,
    guion: [...tocar(0, 2), ...tocar(1, 1)],
  },
  horizonte: 3,
  fotogramas: [0, 3],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  reservarOAdelantarse,
  haySitioYNoCabe,
  compactar,
  unaPaginaQueNoSeMueve,
  libre,
];
