/** Las escenas de la mesa de traducción. Cada explicación usa las cifras que ha calculado el motor. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { hex } from '../comun/direcciones.ts';
import { enumerar } from '../comun/numeros.ts';
import { recorrer } from './consultas.ts';
import { montar, type PaginaDeclarada } from './montar.ts';
import type {
  AccionDeTraduccion,
  ConfiguracionDeTraduccion,
  EstadoDeTraduccion,
  Orden,
  OrdenDeAcceso,
} from './tipos.ts';
import { configurar } from './tipos.ts';

type EscenaDeTraduccion = Escenario<ConfiguracionDeTraduccion, EstadoDeTraduccion, AccionDeTraduccion>;
type FinalDeTraduccion = Final<EstadoDeTraduccion>;

/** Donde dice el programa `misma-direccion` que está su `x`. Es la que se parte a mano en el libro. */
const X = 0x5555_5555_8010n;
const LISTA = 0x7f3a_1240_0000n;
const PAGINA = 4096n;

const pagina = (
  direccion: bigint,
  marco: number,
  contenido: string,
  resto: Partial<PaginaDeclarada> = {},
): PaginaDeclarada => ({ direccion, marco, contenido, ...resto });

const acceder = (direccion: bigint, resto: Partial<OrdenDeAcceso> = {}): OrdenDeAcceso => ({
  tipo: 'acceder',
  nucleo: 0,
  direccion,
  clase: 'leer',
  modo: 'usuario',
  ...resto,
});
const leerX = acceder(X, { variable: 'x' });
const cambiarA = (proceso: string): Orden => ({ tipo: 'cambiar-de-proceso', nucleo: 0, proceso });

const SIN_ATAJOS = { tlb1: 0, tlb2: 0, cacheDeNiveles: 0 };
/** Cada paso es un acceso entero, y las tablas se ven de lejos: lo que importa es lo que va recordando la TLB. */
const DE_UN_VISTAZO = { tlb2: 0, detalle: 'ordenes', tablasPorDentro: false } as const;

const lineasLeidas = ({ estado }: FinalDeTraduccion): number => estado.cuentas.lecturasDeTablas;
const lineas = (cuantas: number): string => `${numeroEscrito(cuantas)} ${cuantas === 1 ? 'línea' : 'líneas'}`;
/** Qué línea se lee en cada tabla para la dirección que se está mirando. */
const indices = ({ estado }: FinalDeTraduccion): readonly number[] =>
  recorrer(estado, estado.nucleos[0]?.proceso ?? '', estado.direccion).leidas.map(({ linea }) => linea);
const elContenido = ({ estado }: FinalDeTraduccion): string => estado.hechos.at(-1)?.contenido ?? 'nada';

// ── Una sola dirección ──

const SOLO_X = montar('x86-64', [{ nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'x = 42')] }]);
const X_Y_LA_VECINA = montar('x86-64', [
  {
    nombre: 'A',
    identificador: 1,
    paginas: [pagina(X, 0xabc, 'x = 42'), pagina(X + PAGINA, 0x5de, 'y = 7')],
  },
]);

const nueveNueveNueveNueveDoce: EscenaDeTraduccion = {
  id: 'nueve-nueve-nueve-nueve-doce',
  titulo: 'Nueve, nueve, nueve, nueve y doce',
  invitacion:
    'La dirección se parte en cuatro números de nueve bits y uno de doce. Cada uno de los cuatro dice qué línea hay que leer en la tabla siguiente. Cambia un bit y mira a qué tabla afecta.',
  configuracion: configurar({
    ...X_Y_LA_VECINA,
    ...SIN_ATAJOS,
    seRetoca: 'direccion',
    nucleos: ['A'],
    guion: [leerX],
  }),
  comparar: {
    rotulos: [`La variable \`x\`, en ${hex(X)}`, `La variable \`y\`, en ${hex(X + PAGINA)}`],
    configuracion: configurar({
      ...X_Y_LA_VECINA,
      ...SIN_ATAJOS,
      seRetoca: 'direccion',
      nucleos: ['A'],
      guion: [acceder(X + PAGINA, { variable: 'y' })],
    }),
  },
  horizonte: 6,
  fotogramas: [0, 1, 3, 5, 6],
  prediccion: {
    pregunta: '¿En cuántas tablas se leerá una línea distinta para `y`, que está 4096 bytes después de `x`?',
    opciones: ['En las cuatro', 'Solo en la última', 'En ninguna: solo cambia el desplazamiento'],
    segun: 'las-dos-historias',
    correcta: (finales) => {
      const [unos, otros] = finales.map(indices);
      const distintas = unos?.filter((linea, nivel) => linea !== otros?.[nivel]).length ?? 0;
      return distintas === 4 ? 0 : distintas === 1 ? 1 : 2;
    },
    explicacion: ([deX, deY]) =>
      `Para \`x\` se leen las líneas ${enumerar(indices(deX).map(numeroEscrito))}; para \`y\`, las líneas ${enumerar(indices(deY).map(numeroEscrito))}. Una página mide 4096 bytes, así que avanzar 4096 deja igual el desplazamiento y suma uno al último índice. Por eso las páginas vecinas comparten casi todo el camino.`,
  },
};

const cuatroLecturasParaUna: EscenaDeTraduccion = {
  id: 'cuatro-lecturas-para-una',
  titulo: 'Cuatro lecturas para hacer una',
  invitacion:
    'El programa lee una variable, y el núcleo todavía no recuerda nada de ella. Las tablas también están en la RAM. Cuenta cuántas veces hay que ir.',
  configuracion: configurar({ ...SOLO_X, nucleos: ['A'], guion: [leerX] }),
  horizonte: 9,
  fotogramas: [0, 4, 6, 8, 9],
  prediccion: {
    pregunta: '¿Cuántas lecturas hará en total el procesador para una sola del programa?',
    opciones: ['Una', 'Dos: la tabla y el dato', 'Cuatro', 'Cinco'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const total = estado.cuentas.lecturasDeTablas + estado.cuentas.datos;
      return total === 1 ? 0 : total === 2 ? 1 : total === 4 ? 2 : 3;
    },
    explicacion: ([final]) =>
      `Lee ${lineas(lineasLeidas(final))}, una de cada tabla, y después el dato: ${lineasLeidas(final) + final.estado.cuentas.datos} en total. Una sola tabla para los 48 bits tendría 68\u202F719 millones de líneas en cada proceso. Con cuatro niveles solo existen las tablas que se usan, a cambio de leer una línea de cada una. Para no pagarlo siempre está la TLB.`,
  },
};

// ── La TLB ──

const enUnProceso = (...paginas: readonly PaginaDeclarada[]) =>
  montar('x86-64', [{ nombre: 'A', identificador: 1, paginas }]);
/** La lista, en páginas de 4 KiB seguidas desde la que contiene `donde`. */
const enPaginas = (donde: bigint, cuantas: number) =>
  enUnProceso(
    ...Array.from({ length: cuantas }, (_, i) =>
      pagina(donde - (donde % PAGINA) + BigInt(i) * PAGINA, 0xa00 + i, `trozo ${i} de la lista`),
    ),
  );
const laLista = (cuantas: number) => enPaginas(LISTA, cuantas);
/** Lee elementos de ocho bytes de una lista que empieza en `donde`: 512 caben en una página. */
const leerDesde = (donde: bigint, ...posiciones: readonly number[]): readonly Orden[] =>
  posiciones.map((posicion) =>
    acceder(donde + BigInt(posicion) * 8n, { variable: `lista[${numeroEscrito(posicion)}]` }),
  );
const leerLista = (...posiciones: readonly number[]): readonly Orden[] => leerDesde(LISTA, ...posiciones);

const laChuleta: EscenaDeTraduccion = {
  id: 'la-chuleta',
  titulo: 'La chuleta',
  invitacion:
    'Dos programas leen seis números de una lista. Uno los lee seguidos y el otro salta de página en página. Mira qué va recordando la TLB en cada caso.',
  configuracion: configurar({
    ...laLista(6),
    nucleos: ['A'],
    guion: leerLista(0, 512, 1024, 1536, 2048, 2560),
    ...DE_UN_VISTAZO,
  }),
  comparar: {
    rotulos: ['Uno de cada página', 'Seis seguidos'],
    configuracion: configurar({
      ...laLista(6),
      nucleos: ['A'],
      guion: leerLista(0, 1, 2, 3, 4, 5),
      ...DE_UN_VISTAZO,
    }),
  },
  horizonte: 6,
  fotogramas: [0, 1, 2, 6],
  prediccion: {
    pregunta:
      '¿Cuántas líneas de tablas leerá el que salta de página en página, si el que lee seguido necesita 4?',
    opciones: ['También 4', '9', '24: cuatro por cada número'],
    segun: 'las-dos-historias',
    correcta: ([saltando]) => (lineasLeidas(saltando) === 4 ? 0 : lineasLeidas(saltando) === 24 ? 2 : 1),
    explicacion: ([saltando, seguidos]) =>
      `Los dos leen seis números. El que va seguido recorre las tablas una vez, ${lineas(lineasLeidas(seguidos))}, y después acierta siempre en la TLB porque todos están en la misma página. El otro estrena página cada vez, pero el procesador también recuerda las tablas intermedias, así que desde la segunda solo lee la última: ${lineasLeidas(saltando)} líneas en total.`,
  },
};

const unaPaginaDeMas: EscenaDeTraduccion = {
  id: 'una-pagina-de-mas',
  titulo: 'Una página de más',
  invitacion:
    'En esta TLB pequeña caben cuatro páginas, y detrás no hay otra. Un programa da dos vueltas a una lista que ocupa cinco. Fíjate en a quién olvida cada vez.',
  configuracion: configurar({
    ...laLista(5),
    nucleos: ['A'],
    guion: leerLista(...[0, 1, 2, 3, 4, 0, 1, 2, 3, 4].map((i) => i * 512)),
    ...DE_UN_VISTAZO,
  }),
  comparar: {
    rotulos: ['Cinco páginas', 'Cuatro páginas'],
    configuracion: configurar({
      ...laLista(4),
      nucleos: ['A'],
      guion: leerLista(...[0, 1, 2, 3, 0, 1, 2, 3].map((i) => i * 512)),
      ...DE_UN_VISTAZO,
    }),
  },
  horizonte: 10,
  fotogramas: [0, 4, 5, 10],
  prediccion: {
    pregunta: '¿Cuántas de las cinco páginas seguirán en la TLB cuando toque usarlas en la segunda vuelta?',
    opciones: ['Cuatro: solo falta una', 'Dos o tres', 'Ninguna'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) =>
      estado.cuentas.aciertosEnTlb1 === 4 ? 0 : estado.cuentas.aciertosEnTlb1 === 0 ? 2 : 1,
    explicacion: ([cinco, cuatro]) =>
      `Con cuatro páginas, la segunda vuelta acierta ${numeroEscrito(cuatro.estado.cuentas.aciertosEnTlb1)} veces; con cinco, ${cinco.estado.cuentas.aciertosEnTlb1 === 0 ? 'ninguna' : numeroEscrito(cinco.estado.cuentas.aciertosEnTlb1)}. Al llegar la quinta se olvida la primera, que es justo la que toca después. Si mides cuánto tarda un acceso según crece la lista, verás un salto brusco cuando deja de caber en la TLB.`,
  },
};

/** La que el libro parte con los dos tamaños: la entrada 241 de la PD es donde se separan los caminos. */
const EN_LA_PILA = 0x7ffd_5e3c_1a48n;
const DOS_MEGAS = PAGINA * 512n;
const EN_UNA_GRANDE = enUnProceso(
  pagina(EN_LA_PILA - (EN_LA_PILA % DOS_MEGAS), 0xa00, 'la lista entera', { bits: 21 }),
);
const repartidos = leerDesde(EN_LA_PILA, 0, 512, 1024, 1536);
const paginasGrandes: EscenaDeTraduccion = {
  id: 'paginas-grandes',
  titulo: 'Páginas de 2 MiB',
  invitacion:
    'La misma lista, repartida en páginas de 4 KiB o dentro de una sola de 2 MiB. El programa lee un número cada 4 KiB. Mira dónde acaba cada recorrido y cuánto ocupa en la TLB.',
  configuracion: configurar({ ...EN_UNA_GRANDE, tlb2: 0, nucleos: ['A'], guion: repartidos }),
  comparar: {
    rotulos: ['Una página de 2 MiB', 'Páginas de 4 KiB'],
    configuracion: configurar({ ...enPaginas(EN_LA_PILA, 4), tlb2: 0, nucleos: ['A'], guion: repartidos }),
  },
  horizonte: 23,
  fotogramas: [0, 6, 8, 16],
  prediccion: {
    pregunta: '¿Cuántas líneas de tablas harán falta para los cuatro números, con la página de 2 MiB?',
    opciones: ['3', '4', '7', '12'],
    segun: 'las-dos-historias',
    correcta: ([grande]) => [3, 4, 7, 12].indexOf(lineasLeidas(grande)),
    explicacion: ([grande, pequenas]) =>
      `Con la de 2 MiB son ${lineasLeidas(grande)}, y con las de 4 KiB, ${lineasLeidas(pequenas)}. La línea de la PD lleva directamente a la página, así que sobra una tabla. Y como una sola entrada de la TLB cubre 512 veces más memoria, los otros tres números ya estaban traducidos. A cambio, el sistema operativo tiene que encontrar 2 MiB seguidos de RAM libre.`,
  },
};

// ── Permisos ──

const CON_UN_LIMITE = montar('x86-64', [
  { nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'x = 42')] },
]);
/** La línea 170 de la PD, sin el bit de escritura. La última línea sí lo tiene. */
const SIN_ESCRIBIR_EN_LA_PD = {
  ...CON_UN_LIMITE.tablas,
  [0x1002]: { 170: (CON_UN_LIMITE.tablas[0x1002]?.[170] ?? 0n) & ~2n },
};
const intentos: readonly Orden[] = [leerX, acceder(X, { variable: 'x', clase: 'escribir', valor: 'x = 43' })];

const noTienesPermiso: EscenaDeTraduccion = {
  id: 'no-tienes-permiso',
  titulo: 'No tienes permiso',
  invitacion:
    'La última línea dice que en esta página se puede escribir. La de la PD, una tabla antes, dice que no. El programa lee `x` y después intenta cambiarla.',
  configuracion: configurar({
    ...CON_UN_LIMITE,
    tablas: SIN_ESCRIBIR_EN_LA_PD,
    tlb2: 0,
    nucleos: ['A'],
    guion: intentos,
  }),
  comparar: {
    rotulos: ['La PD no deja escribir', 'Todas las tablas dejan'],
    configuracion: configurar({ ...CON_UN_LIMITE, tlb2: 0, nucleos: ['A'], guion: intentos }),
  },
  horizonte: 13,
  fotogramas: [0, 6, 8, 10],
  prediccion: {
    pregunta: '¿Qué pasará al escribir, si una tabla dice que no y la última dice que sí?',
    opciones: [
      'Se escribe: manda la última línea',
      'No se escribe: basta con que una lo prohíba',
      'No se puede ni leer',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const [leer, escribir] = estado.hechos.map(({ fallo }) => fallo);
      return leer !== null ? 2 : escribir === null ? 0 : 1;
    },
    explicacion: ([{ estado }]) =>
      `La lectura funciona y la escritura ${estado.hechos.at(-1)?.fallo === null ? 'también' : 'no'}. En x86-64 hacen falta los permisos de todas las tablas del camino, así que el sistema operativo puede proteger 2 MiB de golpe cambiando un solo bit de la PD. El procesador no decide qué hacer con el programa: avisa al sistema operativo, y es él quien lo termina o arregla la página. En RISC-V las líneas intermedias no tienen permisos y decide solo la última.`,
  },
};

// ── Varios procesos ──

const A_Y_B = montar('x86-64', [
  { nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'x = 42')] },
  { nombre: 'B', identificador: 2, paginas: [pagina(X, 0x5de, 'x = 7')] },
]);

const dosProcesosLaMismaDireccion: EscenaDeTraduccion = {
  id: 'dos-procesos-la-misma-direccion',
  titulo: 'Dos procesos, la misma dirección',
  invitacion:
    'A y B son dos ejecuciones del mismo programa, y en los dos la variable `x` está en la misma dirección. A guarda 42 y B guarda 7. Sigue el registro CR3 cuando el núcleo pasa de uno a otro.',
  configuracion: configurar({ ...A_Y_B, nucleos: ['A'], guion: [leerX, cambiarA('B'), leerX] }),
  horizonte: 19,
  fotogramas: [0, 9, 10, 19],
  prediccion: {
    pregunta: '¿Qué leerá B en la dirección en la que A acaba de leer 42?',
    opciones: [
      '42: es la misma dirección',
      '7: su dirección lleva a otro marco',
      'Nada: la dirección es de A',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => (elContenido(final) === 'x = 42' ? 0 : elContenido(final) === 'x = 7' ? 1 : 2),
    explicacion: ([{ estado }]) => {
      const [deA, deB] = estado.hechos.map(({ fisica }) => hex(fisica ?? 0n));
      return `En A la dirección lleva a ${deA ?? ''} y en B, a ${deB ?? ''}. Cada proceso tiene su primera tabla, y CR3 dice cuál se usa. Las entradas de la TLB llevan el número de su proceso, y por eso la que dejó A no engaña a B. Ninguno puede llegar a la memoria del otro si sus tablas no llevan allí.`;
    },
  },
};

const conDosPaginas = (nombre: string, identificador: number, marco: number) => ({
  nombre,
  identificador,
  paginas: [pagina(X, marco, `x de ${nombre}`), pagina(X + PAGINA, marco + 1, `y de ${nombre}`)],
});
const TURNOS = montar('x86-64', [conDosPaginas('A', 1, 0xa00), conDosPaginas('B', 2, 0xb00)]);
const leerXeY: readonly Orden[] = [leerX, acceder(X + PAGINA, { variable: 'y' })];
const guionDeTurnos: readonly Orden[] = [
  ...leerXeY,
  cambiarA('B'),
  ...leerXeY,
  cambiarA('A'),
  ...leerXeY,
  cambiarA('B'),
  ...leerXeY,
];

const cambioDeContexto: EscenaDeTraduccion = {
  id: 'cambio-de-contexto-con-y-sin-pcid',
  titulo: 'Volver y que siga todo ahí',
  invitacion:
    'Dos procesos se turnan en un núcleo, y cada uno usa dos páginas. En una historia, cada entrada de la TLB lleva el número de su proceso. En la otra no lo lleva, y hay que vaciarla en cada turno.',
  configuracion: configurar({ ...TURNOS, nucleos: ['A'], guion: guionDeTurnos, ...DE_UN_VISTAZO }),
  comparar: {
    rotulos: ['Con el número de proceso', 'Vaciando la TLB'],
    configuracion: configurar({
      ...TURNOS,
      nucleos: ['A'],
      guion: guionDeTurnos,
      ...DE_UN_VISTAZO,
      conIdentificador: false,
    }),
  },
  horizonte: 11,
  fotogramas: [0, 3, 6, 11],
  prediccion: {
    pregunta:
      '¿Cuántas líneas de tablas se leerán sin el número de proceso, comparadas con las que se leen con él?',
    opciones: ['Las mismas', 'El doble', 'Ocho veces más'],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) =>
      lineasLeidas(con) === lineasLeidas(sin) ? 0 : lineasLeidas(sin) === 2 * lineasLeidas(con) ? 1 : 2,
    explicacion: ([con, sin]) =>
      `Con el número son ${lineasLeidas(con)} y vaciando, ${lineasLeidas(sin)}. En su segundo turno, cada proceso encuentra sus entradas donde las dejó. Intel llama a ese número PCID, y ARM y RISC-V, ASID. Si hay muchos procesos o usan muchas páginas, entre unos y otros se echan las entradas y la ventaja se pierde.`,
  },
};

const OTRO_SITIO = 0x5600_0000_2010n;
const COMPARTIDO = montar('x86-64', [
  { nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'hola')] },
  { nombre: 'B', identificador: 2, paginas: [pagina(OTRO_SITIO, 0xabc, 'hola')] },
]);

const compartirUnMarco: EscenaDeTraduccion = {
  id: 'compartir-un-marco',
  titulo: 'Dos direcciones y un solo marco',
  invitacion:
    'La última línea de A y la de B llevan al mismo marco, aunque cada proceso lo ve en una dirección distinta. A escribe y después lee B.',
  configuracion: configurar({
    ...COMPARTIDO,
    nucleos: ['A'],
    guion: [
      acceder(X, { clase: 'escribir', valor: 'adiós', variable: 'buzon' }),
      cambiarA('B'),
      acceder(OTRO_SITIO, { variable: 'buzon' }),
    ],
  }),
  horizonte: 19,
  fotogramas: [0, 9, 10, 19],
  prediccion: {
    pregunta: '¿Qué leerá B en su dirección después de que A escriba «adiós» en la suya?',
    opciones: [
      'Lo que había: «hola»',
      'Lo que acaba de escribir A: «adiós»',
      'Una excepción: ese marco es de A',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => (elContenido(final) === 'hola' ? 0 : elContenido(final) === 'adiós' ? 1 : 2),
    explicacion: ([{ estado }]) =>
      `Las dos direcciones acaban en ${hex(estado.hechos.at(-1)?.fisica ?? 0n)}, así que B lee lo que A acaba de escribir sin copiar nada. Así se comparte memoria entre procesos, y así se usa una sola copia de una biblioteca aunque la tengan abierta cien programas.`,
  },
};

// ── Varios núcleos ──

const DE_B = 0x5600_0000_1000n;
const DOS_NUCLEOS = montar('x86-64', [
  { nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'x = 42')] },
  { nombre: 'B', identificador: 2, paginas: [pagina(DE_B, 0x5de, 'otra cosa de B')] },
]);
/** Lo que recuerda cada núcleo cabe en una TLB, y las tablas se ven de lejos: aquí importa quién avisa a quién. */
const SOLO_LA_TLB = { tlb2: 0, cacheDeNiveles: 0, tablasPorDentro: false };
const guionDeAviso: readonly Orden[] = [
  { ...leerX, nucleo: 1 },
  { tipo: 'quitar', nucleo: 0, direccion: X },
  {
    tipo: 'dar',
    nucleo: 0,
    proceso: 'B',
    direccion: DE_B + PAGINA,
    marco: 0xabc,
    contenido: 'la contraseña de B',
  },
  { ...leerX, nucleo: 1 },
];

const avisarALosDemas: EscenaDeTraduccion = {
  id: 'avisar-a-los-demas',
  titulo: 'Avisar a los demás núcleos',
  invitacion:
    'El proceso A corre en dos núcleos. En el 0, el sistema operativo le quita una página y le da el marco a B. El núcleo 1 había usado esa página hace un momento y la tiene en su TLB. Aquí nadie le avisa.',
  configuracion: configurar({
    ...DOS_NUCLEOS,
    ...SOLO_LA_TLB,
    nucleos: ['A', 'A'],
    guion: guionDeAviso,
    avisar: false,
  }),
  comparar: {
    rotulos: ['Sin avisar', 'Avisando'],
    configuracion: configurar({ ...DOS_NUCLEOS, ...SOLO_LA_TLB, nucleos: ['A', 'A'], guion: guionDeAviso }),
  },
  horizonte: 19,
  fotogramas: [0, 7, 8, 11, 14],
  prediccion: {
    pregunta: '¿Qué obtendrá el núcleo 1 al volver a leer `x`, que ya no es de A?',
    opciones: ['`x = 42`, lo que había', 'La contraseña de B', 'Una excepción'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const ultimo = estado.hechos.at(-1);
      if (ultimo?.fallo !== null) return 2;
      return ultimo.ajeno ? 1 : 0;
    },
    explicacion: ([sin, con]) =>
      `Lee «${elContenido(sin)}». La tabla está bien, pero el núcleo 1 no la mira: su TLB le dice que ya sabe la respuesta. ${con.estado.hechos.at(-1)?.fallo === null ? '' : 'Avisando, el mismo acceso acaba en una excepción. '}Con \`INVLPG\`, un núcleo solo borra su propia TLB, así que el sistema operativo tiene que interrumpir a los demás y esperar a que contesten antes de dar el marco a otro. En AArch64 hay una instrucción que borra también las de los demás.`,
  },
};

// ── Otras arquitecturas ──

const CON_CINCO = montar('x86-64-5', [
  { nombre: 'A', identificador: 1, paginas: [pagina(X, 0xabc, 'x = 42')] },
]);
const cincoNiveles: EscenaDeTraduccion = {
  id: 'cinco-niveles',
  titulo: 'Una tabla más',
  invitacion:
    'Con 48 bits se llega a 256 TiB de direcciones y Linux puede usar 64 TiB de RAM, que algunos servidores ya tienen. Los procesadores con 57 bits ponen una quinta tabla delante de las otras cuatro. El programa lee la misma variable en los dos.',
  configuracion: configurar({ ...CON_CINCO, ...SIN_ATAJOS, nucleos: ['A'], guion: [leerX] }),
  comparar: {
    rotulos: ['Cinco niveles', 'Cuatro niveles'],
    configuracion: configurar({ ...SOLO_X, ...SIN_ATAJOS, nucleos: ['A'], guion: [leerX] }),
  },
  horizonte: 7,
  fotogramas: [0, 2, 6, 7],
  prediccion: {
    pregunta: '¿Cuánto costará de más un recorrido entero, si hay 512 veces más direcciones?',
    opciones: ['Nada', 'Una lectura', 'El doble', '512 veces más'],
    segun: 'las-dos-historias',
    correcta: ([cinco, cuatro]) => {
      const deMas = lineasLeidas(cinco) - lineasLeidas(cuatro);
      return deMas === 0 ? 0 : deMas === 1 ? 1 : lineasLeidas(cinco) === 2 * lineasLeidas(cuatro) ? 2 : 3;
    },
    explicacion: ([cinco, cuatro]) =>
      `Se leen ${lineasLeidas(cinco)} líneas y no ${lineasLeidas(cuatro)}. Cada tabla nueva multiplica por 512 las direcciones y suma una sola lectura. Esta dirección cabe en 48 bits, así que en la tabla nueva usa la línea ${indices(cinco)[0] ?? 0}.`,
  },
};

const TRAMPOLIN = 0x3f_ffff_f000n;
const XV6 = montar('sv39', [
  {
    nombre: 'sh',
    identificador: 1,
    paginas: [
      pagina(0n, 0x8_7f5b, 'el código de sh', { ejecutar: true, escribir: false }),
      pagina(TRAMPOLIN, 0x8_0007, 'el trampolín', { usuario: false, escribir: false, ejecutar: true }),
    ],
  },
]);
const sv39DeXv6: EscenaDeTraduccion = {
  id: 'sv39-de-xv6',
  titulo: 'La última página de xv6',
  invitacion:
    'El sistema operativo xv6 usa RISC-V con Sv39, que solo tiene tres tablas. En la página más alta pone el trampolín, el código que entra en el sistema operativo y sale de él. Busca qué línea se lee en cada tabla.',
  configuracion: configurar({
    ...XV6,
    nucleos: ['sh'],
    guion: [acceder(TRAMPOLIN, { clase: 'ejecutar', modo: 'supervisor', variable: 'trampoline' })],
  }),
  horizonte: 8,
  fotogramas: [0, 4, 7, 8],
  prediccion: {
    pregunta:
      '¿Qué líneas se leerán, de la primera tabla a la última, para llegar a la página más alta de xv6?',
    opciones: ['511, 511 y 511', '255, 511 y 511', '255, 255 y 255'],
    segun: 'esta-historia',
    correcta: ([final]) => ['511-511-511', '255-511-511', '255-255-255'].indexOf(indices(final).join('-')),
    explicacion: ([final]) =>
      `Son la ${enumerar(indices(final).map(numeroEscrito))}. La primera se queda en la mitad porque el bit 38 tiene que repetirse en todos los de arriba, y xv6 prefiere no usarlo. Solo el sistema operativo puede ejecutar esta página: el bit U de su línea está apagado.`,
  },
};

const NUCLEO_DE_ARM = 0xffff_0000_1234_5678n;
const EN_ARM = montar('aarch64', [
  {
    nombre: 'A',
    identificador: 1,
    paginas: [
      pagina(X, 0xabc, 'x = 42'),
      pagina(NUCLEO_DE_ARM, 0x777, 'una tabla del sistema operativo', { usuario: false, global: true }),
    ],
  },
  { nombre: 'B', identificador: 2, paginas: [pagina(X, 0x5de, 'x = 7')] },
]);
const delSistema = acceder(NUCLEO_DE_ARM, { modo: 'supervisor' });
const dosRaicesEnAArch64: EscenaDeTraduccion = {
  id: 'dos-raices-en-aarch64',
  titulo: 'Una primera tabla para cada mitad',
  invitacion:
    'En AArch64 las direcciones que empiezan por ceros son del programa y las que empiezan por unos, del sistema operativo. Cada mitad tiene su propia primera tabla. El núcleo cambia de un proceso a otro y repite los dos accesos.',
  configuracion: configurar({
    ...EN_ARM,
    nucleos: ['A'],
    guion: [leerX, delSistema, cambiarA('B'), leerX, delSistema],
    detalle: 'ordenes',
  }),
  horizonte: 5,
  fotogramas: [0, 2, 3, 5],
  prediccion: {
    pregunta: '¿Cuál de las dos direcciones llevará al mismo marco que antes, después de pasar a B?',
    opciones: ['Las dos', 'Solo la del programa', 'Solo la del sistema operativo', 'Ninguna'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [xDeA, sistemaEnA, xDeB, sistemaEnB] = estado.hechos.map(({ fisica }) => fisica);
      const programa = xDeA === xDeB;
      const sistema = sistemaEnA === sistemaEnB;
      return programa && sistema ? 0 : programa ? 1 : sistema ? 2 : 3;
    },
    explicacion: ([{ estado }]) =>
      `Cambiar de proceso solo cambia el registro TTBR0, el de las direcciones bajas. El otro, TTBR1, se queda, porque el sistema operativo es el mismo para todos. Además su página es global, y en el segundo acceso ${estado.hechos.at(-1)?.por === 'tablas' ? 'hay que volver a buscarla' : 'ya estaba en la TLB'}. En x86-64 hay un solo registro, y cada proceso tiene que repetir en su primera tabla las líneas del sistema operativo.`,
  },
};

// ── Libre ──

/** El sistema operativo tiene toda la RAM seguida en su mitad, empezando por el marco 0. */
const TODA_LA_RAM = pagina(0xffff_8880_0000_0000n, 0, 'la RAM entera', {
  bits: 30,
  usuario: false,
  global: true,
});
const DE_TODO = montar('x86-64', [
  {
    nombre: 'A',
    identificador: 1,
    paginas: [
      pagina(0x40_1000n, 0x210, 'el código de A', { ejecutar: true, escribir: false }),
      pagina(X, 0xabc, 'x = 42'),
      pagina(X + PAGINA, 0xabd, 'y = 7'),
      pagina(0x7f3a_4000_0000n, 0x400, '2 MiB de A', { bits: 21 }),
      TODA_LA_RAM,
    ],
  },
  {
    nombre: 'B',
    identificador: 2,
    paginas: [
      pagina(0x40_1000n, 0x210, 'el código de A', { ejecutar: true, escribir: false }),
      pagina(X, 0x5de, 'x = 7'),
      TODA_LA_RAM,
    ],
  },
]);
const libre: EscenaDeTraduccion = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Escribe una dirección, cambia bits de las tablas, pasa de un proceso a otro o quita páginas. Prueba a apagar un bit de una línea que la TLB ya recuerde y mira quién se entera.',
  configuracion: configurar({
    ...DE_TODO,
    seRetoca: 'todo',
    nucleos: ['A', 'B'],
    guion: [
      acceder(0x40_1000n, { clase: 'ejecutar', variable: 'main' }),
      { ...leerX, nucleo: 1 },
      acceder(0x7f3a_4012_3456n, { clase: 'escribir', valor: 'algo nuevo' }),
      acceder(0xffff_8880_0123_4560n),
    ],
  }),
  horizonte: 60,
  fotogramas: [0, 9, 18, 26],
};

export const escenariosDeTraduccion: readonly [EscenaDeTraduccion, ...EscenaDeTraduccion[]] = [
  nueveNueveNueveNueveDoce,
  cuatroLecturasParaUna,
  laChuleta,
  unaPaginaDeMas,
  paginasGrandes,
  noTienesPermiso,
  dosProcesosLaMismaDireccion,
  cambioDeContexto,
  compartirUnMarco,
  avisarALosDemas,
  cincoNiveles,
  sv39DeXv6,
  dosRaicesEnAArch64,
  libre,
];
