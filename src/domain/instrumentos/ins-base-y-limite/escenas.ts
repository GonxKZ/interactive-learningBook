import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Accion, Configuracion, Estado, Orden } from './estado.ts';
import type { Programa } from './reparto.ts';
import { kib } from './textos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const EDITOR: Programa = { id: 'editor', codigo: 10, monton: 6, pila: 3 };
const RELOJ: Programa = { id: 'reloj', codigo: 5, monton: 4, pila: 2 };
const CORREO: Programa = { id: 'correo', codigo: 14, monton: 12, pila: 5 };
const JUEGO: Programa = { id: 'juego', codigo: 16, monton: 13, pila: 4 };
const MAPA: Programa = { id: 'mapa', codigo: 9, monton: 11, pila: 3 };

const cargar = ({ id }: Programa): Orden => ({ tipo: 'cargar', programa: id });
const descargar = ({ id }: Programa): Orden => ({ tipo: 'descargar', programa: id });
const leer = ({ id }: Programa, direccion: number): Orden => ({
  tipo: 'acceder',
  programa: id,
  direccion,
  operacion: 'leer',
});
const escribir = ({ id }: Programa, direccion: number): Orden => ({
  tipo: 'acceder',
  programa: id,
  direccion,
  operacion: 'escribir',
});

/** Las órdenes de carga con todos sus pasos, para tener los programas dentro antes de empezar. */
const yaCargados = (trozos: number, ...programas: readonly Programa[]): readonly Accion[] =>
  programas.flatMap((programa): Accion[] => [
    cargar(programa),
    ...Array.from({ length: trozos }, () => ({ tipo: 'seguir' }) as const),
  ]);

const unaSumaPorAcceso: Escena = {
  id: 'una-suma-por-acceso',
  titulo: 'Una comparación y una suma en cada acceso',
  invitacion:
    'El editor y el reloj piden las mismas direcciones. Avanza paso a paso y mira a qué parte de la RAM va cada una.',
  configuracion: {
    esquema: 'entero',
    conLimite: true,
    programas: [EDITOR, RELOJ],
    guion: [leer(EDITOR, 100), leer(RELOJ, 100), leer(EDITOR, 17000), escribir(EDITOR, 49252)],
  },
  preparacion: yaCargados(1, EDITOR, RELOJ),
  horizonte: 12,
  fotogramas: [0, 3, 6, 11],
  prediccion: {
    pregunta: '¿Qué pasa cuando el editor escribe en la dirección 49\u202F252, la última de la lista?',
    opciones: [
      'El procesador le suma la base y escribe en la memoria del reloj',
      'El procesador se niega antes de sumar nada',
      'La dirección da la vuelta y escribe en su byte 100',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.acceso?.fase === 'excepcion' ? 1 : 0),
    explicacion: ([{ estado }]) =>
      `El límite del editor es ${numeroEscrito(estado.acceso?.limite ?? 0)} y la comparación va antes que la suma. Con la base sumada, esa dirección habría caído cien bytes dentro del reloj, y por eso hace falta comparar.`,
  },
};

const sinLimite: Escena = {
  id: 'sin-limite',
  titulo: 'La misma máquina sin el límite',
  invitacion: 'Las dos máquinas reciben la misma orden. A la segunda le han quitado la comparación.',
  configuracion: {
    esquema: 'entero',
    conLimite: true,
    programas: [EDITOR, RELOJ],
    guion: [escribir(EDITOR, 49252)],
  },
  preparacion: yaCargados(1, EDITOR, RELOJ),
  comparar: {
    rotulos: ['Con límite', 'Sin límite'],
    configuracion: {
      esquema: 'entero',
      conLimite: false,
      programas: [EDITOR, RELOJ],
      guion: [escribir(EDITOR, 49252)],
    },
  },
  horizonte: 4,
  fotogramas: [0, 2],
};

const mudarse: Escena = {
  id: 'mudarse',
  titulo: 'Un programa cambia de sitio y no se entera',
  invitacion:
    'El juego lee su dirección 100, el sistema operativo lo muda y el juego la vuelve a leer. Fíjate en qué números cambian.',
  configuracion: {
    esquema: 'entero',
    conLimite: true,
    programas: [EDITOR, RELOJ, JUEGO],
    guion: [leer(JUEGO, 100), { tipo: 'mudar', programa: JUEGO.id }, leer(JUEGO, 100)],
  },
  preparacion: [...yaCargados(1, EDITOR, RELOJ, JUEGO), descargar(RELOJ)],
  horizonte: 8,
  fotogramas: [0, 3, 4, 7],
  prediccion: {
    pregunta: '¿Qué dirección tiene que pedir el juego, después de la mudanza, para encontrar el mismo byte?',
    opciones: ['Otra, porque ha cambiado de sitio', 'La misma, la 100', 'Depende de cuánto se haya movido'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.acceso?.direccion === 100 && estado.acceso.cae === JUEGO.id ? 1 : 0),
    explicacion: ([{ estado }]) =>
      `El juego vuelve a pedir la ${numeroEscrito(estado.acceso?.direccion ?? 0)} y la suma, con la base nueva, da ${numeroEscrito(estado.acceso?.fisica ?? 0)}. La mudanza ha costado copiar ${kib(estado.copiados)}, y al programa no ha habido que tocarle nada.`,
  },
};

const CINCO = [EDITOR, RELOJ, CORREO, JUEGO, MAPA] as const;

const sitioQueNadieUsa: Escena = {
  id: 'sitio-que-nadie-usa',
  titulo: 'Cinco programas pequeños que llenan la memoria',
  invitacion:
    'Los mismos cinco programas, con dos repartos. Mira qué parte de cada uno está vacía por dentro.',
  configuracion: { esquema: 'entero', conLimite: true, programas: CINCO, guion: CINCO.map(cargar) },
  comparar: {
    rotulos: ['Una base y un límite', 'Un segmento por trozo'],
    configuracion: { esquema: 'segmentos', conLimite: true, programas: CINCO, guion: CINCO.map(cargar) },
  },
  horizonte: 20,
  fotogramas: [0, 4, 10],
  prediccion: {
    pregunta: '¿En cuál de los dos repartos entran los cinco programas?',
    opciones: ['En ninguno', 'Solo con una base y un límite', 'Solo con segmentos', 'En los dos'],
    segun: 'las-dos-historias',
    correcta: ([entero, segmentos]) =>
      (entero.estado.rechazados.length === 0 ? 1 : 0) + (segmentos.estado.rechazados.length === 0 ? 2 : 0),
    explicacion: ([entero, segmentos]) => {
      const usan = segmentos.estado.zonas.reduce((suma, { usados }) => suma + usados, 0);
      return `Entre los cinco usan ${kib(usan)}, y hay sitio de sobra. Con una sola base, cada uno se lleva además los huecos que tiene por dentro, y ${entero.estado.rechazados.length === 1 ? 'el último se queda fuera' : 'no caben todos'}.`;
    },
  },
};

const PEQUENOS = [
  { id: 'editor', codigo: 8, monton: 4, pila: 3 },
  { id: 'reloj', codigo: 7, monton: 4, pila: 4 },
  { id: 'correo', codigo: 4, monton: 8, pila: 3 },
] as const satisfies readonly Programa[];
const GRANDES = [
  { id: 'compilador', codigo: 16, monton: 16, pila: 8 },
  { id: 'juego', codigo: 16, monton: 16, pila: 12 },
  { id: 'mapa', codigo: 16, monton: 16, pila: 16 },
] as const satisfies readonly Programa[];
const DIBUJO: Programa = { id: 'dibujo', codigo: 16, monton: 9, pila: 4 };
const TODOS: readonly Programa[] = [...PEQUENOS, ...GRANDES, DIBUJO];

/** Pequeños y grandes alternados, para que al irse los pequeños queden huecos sueltos. */
const alternados = PEQUENOS.flatMap((pequeno, i): Programa[] => {
  const grande = GRANDES[i];
  return grande === undefined ? [pequeno] : [pequeno, grande];
});

const noCabe: Escena = {
  id: 'no-cabe',
  titulo: 'Hay sitio de sobra y no cabe',
  invitacion:
    'Terminan tres programas pequeños y dejan 60 KiB libres. Después llega el dibujo, que pide 29. Mira la forma que tienen los huecos.',
  configuracion: {
    esquema: 'segmentos',
    conLimite: true,
    programas: TODOS,
    guion: [...PEQUENOS.map(descargar), cargar(DIBUJO)],
  },
  preparacion: yaCargados(3, ...alternados),
  comparar: {
    rotulos: ['Segmentos', 'Páginas'],
    configuracion: {
      esquema: 'paginas',
      conLimite: true,
      programas: TODOS,
      guion: [...PEQUENOS.map(descargar), cargar(DIBUJO)],
    },
  },
  horizonte: 8,
  fotogramas: [0, 3, 5],
  prediccion: {
    pregunta: '¿En cuál de los dos repartos entra el dibujo?',
    opciones: ['En ninguno', 'Solo con segmentos', 'Solo con páginas', 'En los dos'],
    segun: 'las-dos-historias',
    correcta: ([segmentos, paginas]) =>
      (segmentos.estado.rechazados.length === 0 ? 1 : 0) + (paginas.estado.rechazados.length === 0 ? 2 : 0),
    explicacion: ([segmentos, paginas]) => {
      const marcos = paginas.estado.zonas.filter(({ programa }) => programa === DIBUJO.id);
      return `Con segmentos ${segmentos.estado.rechazados.length === 0 ? 'ha entrado' : 'se queda fuera, porque ningún hueco es bastante grande para su código'}. Con páginas se reparte en ${marcos.length} marcos sueltos, y a cada página le vale cualquiera.`;
    },
  },
};

const conPaginas: Escena = {
  id: 'con-paginas',
  titulo: 'Páginas repartidas por toda la RAM',
  invitacion:
    'El dibujo ha ido a parar a los marcos que había libres. Sigue sus cuatro peticiones y busca en su tabla la línea de cada una.',
  configuracion: {
    esquema: 'paginas',
    conLimite: true,
    programas: TODOS,
    guion: [leer(DIBUJO, 5000), leer(DIBUJO, 9000), escribir(DIBUJO, 17000), leer(DIBUJO, 30000)],
  },
  preparacion: [...yaCargados(3, ...alternados), ...PEQUENOS.map(descargar), ...yaCargados(3, DIBUJO)],
  horizonte: 15,
  fotogramas: [0, 4, 8, 15],
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Carga y descarga programas, junta los huecos y pide las direcciones que quieras. Intenta dejar fuera a uno que cabría.',
  configuracion: {
    esquema: 'segmentos',
    conLimite: true,
    programas: CINCO,
    guion: [cargar(EDITOR), cargar(RELOJ), leer(EDITOR, 16484)],
  },
  horizonte: 40,
  fotogramas: [0, 8],
};

export const escenas = [
  unaSumaPorAcceso,
  sinLimite,
  mudarse,
  sitioQueNadieUsa,
  noCabe,
  conPaginas,
  libre,
] as const satisfies readonly Escena[];
