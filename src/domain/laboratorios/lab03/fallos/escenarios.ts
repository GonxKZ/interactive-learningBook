/** Las escenas de la mesa de fallos de página. Cada explicación usa las cifras que ha calculado el motor. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { unaOVarias } from '../comun/numeros.ts';
import { comprometidas, marcosEnUso, proporcional, reservadas, residentes } from './consultas.ts';
import { enPartes } from './piezas.ts';
import { enPaginas } from './textos.ts';
import type { AccionDeFallos, ConfiguracionDeFallos, EstadoDeFallos, Orden, Region } from './tipos.ts';
import { configurar } from './tipos.ts';

type EscenaDeFallos = Escenario<ConfiguracionDeFallos, EstadoDeFallos, AccionDeFallos>;
type FinalDeFallos = Final<EstadoDeFallos>;

/** La página que empieza en la dirección 0x7f3a00000000. */
const BASE = 0x7_f3a0_0000;
const datos: Region = {
  nombre: 'datos',
  inicio: BASE,
  paginas: 4,
  archivo: null,
  compartida: false,
  escribir: true,
};
const deArchivo = (nombre: string, archivo: string, resto: Partial<Region> = {}): Region => ({
  ...datos,
  nombre,
  inicio: BASE + 0x1000,
  archivo: { nombre: archivo, desde: 0 },
  ...resto,
});

const reservar = (region: Region, proceso = 'A'): Orden => ({ tipo: 'reservar', proceso, region });
const leer = ({ inicio }: Region, indice: number, proceso = 'A'): Orden => ({
  tipo: 'leer',
  proceso,
  pagina: inicio + indice,
});
const escribir = ({ inicio }: Region, indice: number, contenido: string, proceso = 'A'): Orden => ({
  tipo: 'escribir',
  proceso,
  pagina: inicio + indice,
  contenido,
});
const fork = (hijo: string): Orden => ({ tipo: 'fork', proceso: 'A', hijo });
const enteras = (cuantas: number): readonly AccionDeFallos[] =>
  Array.from({ length: cuantas }, () => ({ tipo: 'orden-entera' }));

const fallos = ({ estado }: FinalDeFallos): number => estado.cuentas.menores + estado.cuentas.mayores;
/** En qué marco ha quedado guardado algo. */
const elMarcoDe = ({ estado }: FinalDeFallos, contenido: string): string =>
  numeroEscrito(estado.marcos.findIndex((marco) => marco?.contenido === contenido));
const loUltimo = ({ estado }: FinalDeFallos): string => estado.hechos.at(-1)?.contenido ?? 'nada';

// ── Memoria que no viene de ningún archivo ──

const programa = deArchivo('programa', 'visor', { paginas: 6, escribir: false });
const variables: Region = { ...datos, paginas: 10 };

const reservarNoEsTener: EscenaDeFallos = {
  id: 'reservar-no-es-tener',
  titulo: 'Reservar no es tener',
  invitacion:
    'Un visor reserva seis páginas para su programa, que está en un archivo, y diez para sus datos. Después lee una de las primeras y escribe en dos de las segundas. Sigue las tres cuentas: reservado, comprometido y residente.',
  configuracion: configurar({
    procesos: ['A'],
    archivos: [
      {
        nombre: 'visor',
        paginas: ['inicio', 'abrir', 'leer', 'pintar', 'cerrar', 'textos'],
        enMemoria: [0],
      },
    ],
    guion: [
      reservar(programa),
      reservar(variables),
      leer(programa, 0),
      escribir(variables, 0, 'ancho'),
      escribir(variables, 1, 'alto'),
    ],
    detalle: 'ordenes',
  }),
  horizonte: 5,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Cuánta memoria ocupará el visor al terminar?',
    opciones: [
      '16 páginas: todas las que ha reservado',
      '10 páginas: las que le han prometido',
      '3 páginas: las que ha usado',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      [reservadas(estado, 'A'), comprometidas(estado), residentes(estado, 'A')].indexOf(marcosEnUso(estado)),
    explicacion: ([{ estado }]) =>
      `Tiene ${enPaginas(reservadas(estado, 'A'))} de direcciones. El sistema operativo se ha comprometido a encontrar sitio para ${numeroEscrito(comprometidas(estado))}, las de los datos, porque las del programa se pueden volver a leer del archivo. En la memoria hay ${numeroEscrito(residentes(estado, 'A'))}. Las tres cuentas son ciertas, y cada una contesta a una pregunta distinta.`,
  },
};

const laPrimeraVez: EscenaDeFallos = {
  id: 'la-primera-vez',
  titulo: 'La primera vez que se toca una página',
  invitacion:
    'El programa acaba de reservar cuatro páginas. Escribe dos veces en la página 1 y una en la 2. Mira quién trabaja en cada escritura.',
  configuracion: configurar({
    procesos: ['A'],
    marcos: 8,
    guion: [
      reservar(datos),
      escribir(datos, 1, 'hola'),
      escribir(datos, 1, 'adiós'),
      escribir(datos, 2, 'y otra'),
    ],
  }),
  preparacion: enteras(1),
  horizonte: 11,
  fotogramas: [0, 1, 3, 5, 6],
  prediccion: {
    pregunta: '¿Cuántos fallos de página habrá en las tres escrituras?',
    opciones: ['Ninguno: la memoria ya es suya', 'Uno', 'Dos: uno por página', 'Tres: uno por escritura'],
    segun: 'esta-historia',
    correcta: ([final]) => fallos(final),
    explicacion: ([final]) =>
      `Hay ${numeroEscrito(fallos(final))}. La primera escritura en cada página se encuentra con que no hay marco, y el sistema operativo busca uno, lo llena de ceros y lo apunta en la tabla. El procesador repite la instrucción y el programa sigue sin haberse enterado. La segunda escritura en la página 1 ya encuentra el marco.`,
  },
};

const ESCRIBE_AL_FINAL = escribir(datos, 3, 'algo');
const elCeroCompartido: EscenaDeFallos = {
  id: 'el-cero-compartido',
  titulo: 'Leer donde nadie ha escrito',
  invitacion:
    'Un programa lee sus cuatro páginas nuevas y después escribe en la última. Otro escribe en ella sin leer nada. Fíjate en adónde llevan las cuatro lecturas.',
  configuracion: configurar({
    procesos: ['A'],
    marcos: 8,
    guion: [
      reservar(datos),
      leer(datos, 0),
      leer(datos, 1),
      leer(datos, 2),
      leer(datos, 3),
      ESCRIBE_AL_FINAL,
    ],
    detalle: 'ordenes',
  }),
  preparacion: enteras(1),
  comparar: {
    rotulos: ['Leyendo antes', 'Sin leer'],
    configuracion: configurar({
      procesos: ['A'],
      marcos: 8,
      guion: [reservar(datos), ESCRIBE_AL_FINAL],
      detalle: 'ordenes',
    }),
  },
  horizonte: 5,
  fotogramas: [0, 1, 4, 5],
  prediccion: {
    pregunta: '¿Cuántos marcos gastará el que lee las cuatro páginas y escribe en una?',
    opciones: ['Ninguno', 'Uno', 'Cuatro'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => (marcosEnUso(estado) === 4 ? 2 : marcosEnUso(estado)),
    explicacion: ([leyendo, sinLeer]) =>
      `Gasta ${numeroEscrito(marcosEnUso(leyendo.estado))}, lo mismo que el que no ha leído. Las cuatro lecturas llevan a un marco lleno de ceros que el sistema operativo presta a todos. Lo que sí cuesta es pedirlo: el primero ha tenido ${unaOVarias(fallos(leyendo), 'fallo', 'fallos')} y el segundo, ${numeroEscrito(fallos(sinLeer))}. Si vas a escribir en toda la memoria que pides, leerla antes solo añade fallos.`,
  },
};

const escribirDondeNoHayNada: EscenaDeFallos = {
  id: 'escribir-donde-no-hay-nada',
  titulo: 'Escribir donde no hay nada',
  invitacion:
    'El programa tiene cuatro páginas reservadas y ninguna con marco. Escribe en la última y, por un error en un bucle, también justo detrás. Las dos escrituras empiezan igual.',
  configuracion: configurar({
    procesos: ['A'],
    marcos: 8,
    guion: [reservar(datos), escribir(datos, 3, 'hola'), escribir(datos, 4, 'de más')],
  }),
  preparacion: enteras(1),
  horizonte: 7,
  fotogramas: [0, 1, 2, 5, 6, 7],
  prediccion: {
    pregunta: '¿Cuál de las dos escrituras terminará con el programa?',
    opciones: [
      'La primera: esa página no tiene marco',
      'La segunda: esa dirección no es de ninguna región',
      'Las dos',
      'Ninguna',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [primera, segunda] = estado.hechos.map(({ senal }) => senal !== null);
      if (primera === segunda) return primera === true ? 2 : 3;
      return primera === true ? 0 : 1;
    },
    explicacion: ([{ estado }]) =>
      `El procesador no distingue una de otra: en las dos falta la página y salta al sistema operativo, que mira sus notas. La primera dirección es de \`datos\`, así que pone un marco. La segunda no es de ninguna región, y manda ${estado.hechos.at(-1)?.senal ?? 'una señal'}. De los dos fallos de página, solo el segundo es un error del programa.`,
  },
};

// ── Archivos ──

const CALLES = ['centro', 'norte', 'sur', 'este', 'oeste', 'puerto', 'monte', 'leyenda'];
const mapa = deArchivo('mapa', 'calles.map', { paginas: 8, escribir: false });

const falloMayor: EscenaDeFallos = {
  id: 'fallo-mayor',
  titulo: 'Ir al disco una sola vez',
  invitacion:
    'Dos procesos abren el mismo mapa de calles, que está en el disco. A lee la página 2, y después la lee B. Compara lo que hace el sistema operativo en cada fallo.',
  configuracion: configurar({
    procesos: ['A', 'B'],
    marcos: 8,
    archivos: [{ nombre: 'calles.map', paginas: CALLES }],
    guion: [reservar(mapa), reservar(mapa, 'B'), leer(mapa, 2), leer(mapa, 2, 'B')],
  }),
  preparacion: enteras(2),
  horizonte: 10,
  fotogramas: [0, 2, 3, 5, 8, 10],
  prediccion: {
    pregunta: '¿Cómo será el fallo de B, que lee la misma página que A acaba de leer?',
    opciones: [
      'Mayor: es la primera vez que B la usa',
      'Menor: la página ya está en la memoria',
      'No habrá fallo: A ya la ha leído',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { fallo } = estado.hechos.at(-1) ?? {};
      return fallo === 'mayor' ? 0 : fallo === 'menor' ? 1 : 2;
    },
    explicacion: ([final]) =>
      `B falla porque tiene su propia tabla de páginas, y en ella esa página no está todavía. Pero el contenido ya está en el marco ${elMarcoDe(final, 'sur')}, y basta con apuntarlo. Para los dos procesos ha habido ${unaOVarias(final.estado.cuentas.lecturasDeDisco, 'lectura', 'lecturas')} del disco.`,
  },
};

const recorrerElMapa: readonly Orden[] = [reservar(mapa), ...CALLES.map((_, indice) => leer(mapa, indice))];
const elArchivoYaEstaba: EscenaDeFallos = {
  id: 'el-archivo-ya-estaba',
  titulo: 'El archivo ya estaba en la memoria',
  invitacion:
    'Un programa recorre las ocho páginas de un mapa. En una historia, otro programa lo ha leído hace un momento. En la otra, solo está en el disco.',
  configuracion: configurar({
    procesos: ['A'],
    archivos: [{ nombre: 'calles.map', paginas: CALLES, enMemoria: CALLES.map((_, indice) => indice) }],
    guion: recorrerElMapa,
    detalle: 'ordenes',
  }),
  preparacion: enteras(1),
  comparar: {
    rotulos: ['Ya estaba', 'Solo en el disco'],
    configuracion: configurar({
      procesos: ['A'],
      archivos: [{ nombre: 'calles.map', paginas: CALLES }],
      guion: recorrerElMapa,
      detalle: 'ordenes',
    }),
  },
  horizonte: 8,
  fotogramas: [0, 1, 2, 8],
  prediccion: {
    pregunta: '¿Cuántos fallos habrá al recorrer las ocho páginas, si el archivo ya estaba en la memoria?',
    opciones: ['Ninguno', 'Uno', 'Ocho'],
    segun: 'las-dos-historias',
    correcta: ([estaba]) => (fallos(estaba) === 8 ? 2 : fallos(estaba)),
    explicacion: ([estaba, noEstaba]) =>
      `Hay ${numeroEscrito(fallos(estaba))}, y es menor. Al atender la primera página, el sistema operativo apunta también las vecinas que ya tiene en la memoria. En la otra historia hay ${unaOVarias(noEstaba.estado.cuentas.mayores, 'fallo mayor', 'fallos mayores')}, uno por página. Linux suele leer unas cuantas por adelantado y se ahorra casi todos. Aquí no lo hace, para que se vea lo que cuesta cada una.`,
  },
};

const lista = (compartida: boolean): Region => deArchivo('lista', 'notas.txt', { paginas: 2, compartida });
const compartidoYPrivado: EscenaDeFallos = {
  id: 'archivo-proyectado-compartido-y-privado',
  titulo: 'El mismo archivo, compartido y privado',
  invitacion:
    'A y B tienen en su espacio el archivo `notas.txt`, que empieza con «leche». A lo ha pedido compartido y B, privado. Los dos escriben en la misma página, primero A y después B, y al final otro programa abre el archivo.',
  configuracion: configurar({
    procesos: ['A', 'B'],
    marcos: 8,
    archivos: [{ nombre: 'notas.txt', paginas: ['leche', 'huevos'], enMemoria: [0] }],
    guion: [
      reservar(lista(true)),
      reservar(lista(false), 'B'),
      escribir(lista(true), 0, 'pan'),
      escribir(lista(false), 0, 'vino', 'B'),
      { tipo: 'leer-de-fuera', archivo: 'notas.txt', pagina: 0 },
    ],
    detalle: 'ordenes',
  }),
  preparacion: enteras(2),
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué leerá ese otro programa en la primera página?',
    opciones: ['Lo que había al principio', 'Lo que ha escrito A', 'Lo que ha escrito B, que es el último'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const cual = estado.cache['notas.txt']?.[0];
      const contenido = cual === undefined ? undefined : estado.marcos[cual]?.contenido;
      return contenido === 'pan' ? 1 : contenido === 'vino' ? 2 : 0;
    },
    explicacion: ([final]) =>
      `A escribe en el marco ${elMarcoDe(final, 'pan')}, que es el del archivo y el que usa cualquiera que lo abra. Para B, el sistema operativo ha copiado la página en el marco ${elMarcoDe(final, 'vino')}, y lo que escribe se queda allí. El disco tiene todavía «${final.estado.disco['notas.txt']?.[0] ?? ''}», y lo de A se guardará más tarde.`,
  },
};

// ── fork ──

const CON_TRES_PAGINAS: readonly Orden[] = [
  reservar(datos),
  escribir(datos, 0, 'nombre'),
  escribir(datos, 1, 'fecha'),
  escribir(datos, 2, 'notas'),
];
const LOS_DOS_ESCRIBEN: readonly Orden[] = [
  ...CON_TRES_PAGINAS,
  fork('B'),
  escribir(datos, 0, 'otro nombre', 'B'),
  escribir(datos, 0, 'nombre corregido'),
];
const conFork = { procesos: ['A'], marcos: 8, detalle: 'ordenes' } as const;

const forkSinCopiar: EscenaDeFallos = {
  id: 'fork-sin-copiar',
  titulo: '`fork` no copia casi nada',
  invitacion:
    'A tiene tres páginas escritas y crea a B, que tiene que recibir una copia de las tres. Después B escribe en la página 0, y A también.',
  configuracion: configurar({ ...conFork, guion: LOS_DOS_ESCRIBEN }),
  preparacion: enteras(CON_TRES_PAGINAS.length),
  comparar: {
    rotulos: ['Copiar al escribir', 'Copiarlo todo'],
    configuracion: configurar({ ...conFork, guion: LOS_DOS_ESCRIBEN, fork: 'todo' }),
  },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuántas páginas se habrán copiado cuando hayan escrito los dos en la misma?',
    opciones: ['Ninguna', 'Una', 'Dos: una por cada uno que escribe', 'Tres: todas las de A'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => estado.cuentas.copias,
    explicacion: ([alEscribir, todo]) =>
      `Se copia ${numeroEscrito(alEscribir.estado.cuentas.copias)}. \`fork\` deja a los dos con los mismos marcos y sin permiso para escribir. B escribe primero, falla y se lleva la copia. Cuando escribe A también hay un fallo, pero ya es el único que usa la página vieja, y le basta con recuperar el permiso. De la otra manera se habrían copiado ${numeroEscrito(todo.estado.cuentas.copias)}, y dos no las habría cambiado nadie.`,
  },
};

const EL_HIJO_ESCRIBE: readonly Orden[] = [
  reservar(datos),
  escribir(datos, 0, 'del padre'),
  fork('B'),
  escribir(datos, 0, 'del hijo', 'B'),
  leer(datos, 0),
];
const forkSinQuitarElPermiso: EscenaDeFallos = {
  id: 'fork-sin-quitar-el-permiso',
  titulo: 'Si `fork` no quitara el permiso',
  invitacion:
    'Este sistema operativo está mal hecho: al crear a B le da los marcos de A, pero les deja a los dos el permiso de escribir. B escribe en la página 0 y después A la lee.',
  configuracion: configurar({ ...conFork, guion: EL_HIJO_ESCRIBE, protegerAlCopiar: false }),
  preparacion: enteras(2),
  comparar: {
    rotulos: ['Sin quitarlo', 'Quitándolo'],
    configuracion: configurar({ ...conFork, guion: EL_HIJO_ESCRIBE }),
  },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué leerá A en su página 0?',
    opciones: ['Lo que escribió él', 'Lo que ha escrito su hijo', 'Nada: termina con SIGSEGV'],
    segun: 'las-dos-historias',
    correcta: ([final]) => (loUltimo(final) === 'del padre' ? 0 : loUltimo(final) === 'del hijo' ? 1 : 2),
    explicacion: ([sin, con]) =>
      `Lee «${loUltimo(sin)}». B tiene permiso y escribe sin que el sistema operativo se entere, en un marco que es también el de A. En el sistema que quita el permiso, la escritura de B es un fallo, se hace la copia y A lee «${loUltimo(con)}». Sin ese fallo, nadie sabría cuándo hay que copiar.`,
  },
};

/** Los que quedan cuando termina D. */
const NOMBRES = ['A', 'B', 'C'];
const rssFrenteAPss: EscenaDeFallos = {
  id: 'rss-frente-a-pss',
  titulo: 'Cuatro procesos que dicen ocupar cuatro páginas',
  invitacion:
    'A tiene cuatro páginas escritas y crea a B, a C y a D. Después C escribe en una y D termina. Cada proceso dice cuántas páginas tiene en la memoria, y los tres que quedan dicen lo mismo. Mira cómo cambia la parte que le toca a cada uno, y prueba con otros que escriban o que mueran.',
  configuracion: configurar({
    mandaElLector: true,
    ...conFork,
    guion: [
      reservar(datos),
      ...['uno', 'dos', 'tres', 'cuatro'].map((texto, indice) => escribir(datos, indice, texto)),
      fork('B'),
      fork('C'),
      fork('D'),
      escribir(datos, 0, 'cinco', 'C'),
      { tipo: 'terminar', proceso: 'D' },
    ],
  }),
  preparacion: enteras(5),
  horizonte: 5,
  fotogramas: [0, 1, 3, 4, 5],
  prediccion: {
    pregunta: '¿Cuánta memoria ocuparán al final entre los tres que quedan?',
    opciones: ['4 páginas', '5 páginas', '12 páginas'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [4, 5, 12].indexOf(marcosEnUso(estado)),
    explicacion: ([{ estado }]) => {
      const suma = NOMBRES.reduce((total, nombre) => total + residentes(estado, nombre), 0);
      const partes = NOMBRES.map((nombre) => `${nombre}, ${enPartes(proporcional(estado, nombre))}`);
      return `Ocupan ${numeroEscrito(marcosEnUso(estado))}. Si sumas lo que dice cada uno salen ${numeroEscrito(suma)}, porque cada marco compartido se cuenta una vez por proceso. También se puede repartir cada marco entre los que lo usan: ${partes.join('; ')}. Esas partes sí suman lo que se ocupa. Linux da las dos cuentas, y las llama Rss y Pss. Al terminar D ha subido la parte de los tres sin que ninguno haga nada, porque lo que le tocaba a él se reparte ahora entre menos.`;
    },
  },
};

// ── Sin marcos ──

const cinco: Region = { ...datos, paginas: 5 };
const PROMETER_DE_MAS: readonly Orden[] = [
  reservar(cinco),
  reservar(cinco, 'B'),
  ...['a', 'b', 'c', 'd'].map((texto, indice) => escribir(cinco, indice, texto)),
  ...['x', 'y', 'z'].map((texto, indice) => escribir(cinco, indice, texto, 'B')),
];
const sinBastantesMarcos = {
  procesos: ['A', 'B'],
  marcos: 6,
  guion: PROMETER_DE_MAS,
  detalle: 'ordenes',
} as const;
const sobrecompromiso: EscenaDeFallos = {
  id: 'sobrecompromiso',
  titulo: 'Prometer más de lo que hay',
  invitacion:
    'Hay seis marcos. A reserva cinco páginas y B, otras cinco. A usa cuatro y B empieza a usar las suyas. En la otra historia, el sistema operativo no promete nunca más de lo que tiene.',
  configuracion: configurar(sinBastantesMarcos),
  comparar: {
    rotulos: ['Como Linux', 'Solo lo que hay'],
    configuracion: configurar({ ...sinBastantesMarcos, compromiso: 'nunca' }),
  },
  horizonte: 9,
  fotogramas: [0, 2, 6, 8, 9],
  prediccion: {
    pregunta: '¿Qué pasará cuando B escriba en su tercera página y ya no quede ningún marco?',
    opciones: [
      'La escritura de B devuelve un error',
      'Termina B, que es quien lo pide',
      'Termina A, que es el que más ocupa',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const [a, b] = estado.procesos.map(({ senal }) => senal !== null);
      return a === true ? 2 : b === true ? 1 : 0;
    },
    explicacion: ([con, sin]) =>
      `Una escritura no puede devolver un error, así que alguien tiene que dejar su sitio. El sistema operativo elige al que más ocupa, y A recibe ${con.estado.procesos[0]?.senal ?? 'nada'} sin haber hecho nada raro. En la otra historia, la petición de B se rechaza al principio, cuando todavía puede hacer algo. Pero este programa no mira si le han dicho que no, y termina con ${sin.estado.procesos[1]?.senal ?? 'nada'} la primera vez que escribe.`,
  },
};

const fotos = deArchivo('fotos', 'album.jpg', { paginas: 6 });
const libre: EscenaDeFallos = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Dos procesos, ocho marcos y un archivo. Lee, escribe, crea hijos y suelta memoria. Prueba a quedarte sin marcos y mira a quién le toca.',
  configuracion: configurar({
    mandaElLector: true,
    procesos: ['A', 'B'],
    marcos: 8,
    archivos: [
      {
        nombre: 'album.jpg',
        paginas: ['playa', 'sierra', 'boda', 'gato', 'nieve', 'feria'],
        enMemoria: [0, 1],
      },
    ],
    guion: [
      reservar(datos),
      escribir(datos, 0, 'hola'),
      reservar(fotos, 'B'),
      leer(fotos, 0, 'B'),
      escribir(fotos, 1, 'sierra, recortada', 'B'),
      { tipo: 'olvidar', proceso: 'A', pagina: BASE, cuantas: 1 },
      leer(datos, 0),
      { tipo: 'soltar', proceso: 'B', region: 'fotos' },
      { tipo: 'terminar', proceso: 'B' },
    ],
  }),
  horizonte: 25,
  fotogramas: [0, 6, 13],
};

export const escenariosDeFallos: readonly [EscenaDeFallos, ...EscenaDeFallos[]] = [
  reservarNoEsTener,
  laPrimeraVez,
  elCeroCompartido,
  escribirDondeNoHayNada,
  falloMayor,
  elArchivoYaEstaba,
  compartidoYPrivado,
  forkSinCopiar,
  forkSinQuitarElPermiso,
  rssFrenteAPss,
  sobrecompromiso,
  libre,
];
