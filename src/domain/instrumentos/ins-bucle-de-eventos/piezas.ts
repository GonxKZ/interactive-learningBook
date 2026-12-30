/** Las piezas: el programa, lo que está en marcha, las dos colas, las que aún no están en ninguna y lo escrito. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { literal } from '../../texto/marcado.ts';
import { sentenciaDe } from './bucle.ts';
import type { Estado, Tarea } from './bucle.ts';
import { nombrar, nombreDeFuncion } from './textos.ts';

export const idDeTarea = ({ id }: Tarea): IdPieza => `tarea-${id}`;
export const idDeEscrito = (lugar: number): IdPieza => `escrito/${lugar + 1}`;

const COLAS = ['en-marcha', 'microtareas', 'esperan', 'temporizadores'] as const;
export type Cola = (typeof COLAS)[number];

/** Las tareas que hay en cada sitio, en el orden en que saldrán. */
export function tareasEn(estado: Estado, cola: Cola): readonly Tarea[] {
  switch (cola) {
    case 'en-marcha':
      return estado.enMarcha === null ? [] : [estado.enMarcha];
    case 'microtareas':
      return estado.micro;
    case 'esperan':
      return estado.promesas.flatMap(({ esperan }) => esperan);
    case 'temporizadores':
      return estado.temporizadores;
  }
}

/** Las de primer nivel, que están siempre. */
export const piezas = (): readonly IdPieza[] => ['programa', ...COLAS, 'reloj', 'escrito'];

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(),
  ...COLAS.flatMap((cola) => tareasEn(estado, cola).map(idDeTarea)),
  ...estado.escrito.map((_, lugar) => idDeEscrito(lugar)),
];

const conMayuscula = (texto: string): string => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
const cuantas = (numero: number, una: string, varias: string): string =>
  numero === 0 ? 'nada' : `${numero} ${numero === 1 ? una : varias}`;

/* — Los sitios ——————————————————————————————————————————————————————————— */

const SITIOS: Readonly<Record<Cola, { readonly nombre: string; readonly explicacion: string }>> = {
  'en-marcha': {
    nombre: 'En marcha',
    explicacion:
      'Solo hay un hilo, así que solo se ejecuta una cosa a la vez, y llega hasta el final. Lo que apunte mientras tanto se queda esperando en una cola.',
  },
  microtareas: {
    nombre: 'La cola de microtareas',
    explicacion:
      'Aquí van las funciones de los `then` y lo que hay detrás de cada `await`. En cuanto no hay nada en marcha sale la primera, y no se mira otra cosa hasta que la cola está vacía.',
  },
  esperan: {
    nombre: 'Las que esperan a una promesa',
    explicacion:
      'No están todavía en ninguna cola. Cuando acabe la función que tienen delante, entrarán en la de microtareas.',
  },
  temporizadores: {
    nombre: 'Los temporizadores',
    explicacion:
      'Van en el orden en que vencen. De aquí sale uno cuando no hay nada en marcha y la cola de microtareas está vacía, y después se vuelve a mirar esa cola.',
  },
};

/** Lo que está en marcha, y la función a la que ha llamado si va por dentro de otra. */
function loQueCorre(estado: Estado): string {
  if (estado.enMarcha === null) return 'nada';
  const nombre = nombrar(estado, estado.enMarcha);
  const dentro = estado.pila.at(-1);
  return estado.pila.length < 2 || dentro === undefined
    ? nombre
    : `${nombre}, dentro de ${nombreDeFuncion(estado, dentro.funcion)}`;
}

function piezaDelSitio(estado: Estado, cola: Cola): PiezaViva {
  const tareas = tareasEn(estado, cola);
  return {
    id: cola,
    padre: null,
    ...SITIOS[cola],
    valor: cola === 'en-marcha' ? loQueCorre(estado) : cuantas(tareas.length, 'función', 'funciones'),
    partes: tareas.map(idDeTarea),
    relaciones: [],
  };
}

/* — Las tareas ——————————————————————————————————————————————————————————— */

const DE_CADA_CLASE: Readonly<Record<Tarea['clase'], string>> = {
  programa:
    'El programa entero es una tarea más. Nada de lo que apunte puede empezar hasta que llegue al final.',
  then: 'Se ha apuntado con un `then`.',
  await: 'Es lo que viene detrás de un `await`. Se apunta igual que la función de un `then`.',
  temporizador:
    'Se ha apuntado con `setTimeout`. Cuando venza tendrá que esperar, además, a que no quede ninguna microtarea.',
  enlace:
    'Una función ha devuelto una promesa, y quien esperaba a esa función tiene que esperar también a la promesa. Enlazar las dos gasta un par de microtareas.',
};

/** Quién tiene que acabar para que se cumpla la promesa a la que espera. */
function aQuienEspera(estado: Estado, tarea: Tarea): Tarea | undefined {
  const promesa = estado.promesas.find(({ esperan }) => esperan.some(({ id }) => id === tarea.id));
  return COLAS.flatMap((cola) => tareasEn(estado, cola)).find(
    (otra) => otra.clase !== 'programa' && otra.promesa === promesa?.id,
  );
}

function piezaDeTarea(estado: Estado, tarea: Tarea, cola: Cola): PiezaViva {
  const lugar = tareasEn(estado, cola).findIndex(({ id }) => id === tarea.id);
  const espera = cola === 'esperan' ? aQuienEspera(estado, tarea) : undefined;
  const vence = estado.temporizadores.find(({ id }) => id === tarea.id)?.vence ?? 0;
  const donde: Readonly<Record<Cola, string>> = {
    'en-marcha': 'en marcha',
    microtareas: lugar === 0 ? 'es la siguiente' : `tiene ${lugar} delante`,
    esperan: `espera a ${espera === undefined ? 'una promesa' : nombrar(estado, espera)}`,
    temporizadores: `a los ${vence} ms`,
  };
  return {
    id: idDeTarea(tarea),
    padre: cola,
    nombre: conMayuscula(nombrar(estado, tarea)),
    valor: donde[cola],
    explicacion: DE_CADA_CLASE[tarea.clase],
    partes: [],
    relaciones:
      espera === undefined
        ? []
        : [
            {
              tipo: 'espera',
              hacia: idDeTarea(espera),
              explicacion: 'Entra en la cola cuando acabe esa.',
            },
          ],
  };
}

/* — Lo demás ————————————————————————————————————————————————————————————— */

function piezaDelPrograma(estado: Estado): PiezaViva {
  const marco = estado.pila.at(-1);
  const linea = marco === undefined ? undefined : sentenciaDe(estado, marco)?.linea;
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    valor: linea === undefined ? 'no se ejecuta ninguna línea' : `va por la línea ${linea}`,
    explicacion:
      'Una línea que apunta una función no la ejecuta. La deja en una cola y sigue por la línea siguiente.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  for (const cola of COLAS) {
    if (id === cola) return piezaDelSitio(estado, cola);
    const tarea = tareasEn(estado, cola).find((una) => idDeTarea(una) === id);
    if (tarea !== undefined) return piezaDeTarea(estado, tarea, cola);
  }
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'programa') return piezaDelPrograma(estado);
  if (id === 'reloj')
    return {
      ...suelta,
      nombre: 'El reloj',
      valor: `${estado.ahora} ms`,
      explicacion:
        'Lo que ha pasado desde que empezó. Aquí ejecutar una línea no cuesta tiempo, así que solo avanza cuando no queda nada que hacer hasta el próximo temporizador.',
    };
  if (id === 'escrito')
    return {
      ...suelta,
      nombre: 'Lo que ha escrito',
      valor: cuantas(estado.escrito.length, 'línea', 'líneas'),
      explicacion: 'Una línea por cada `console.log` que se ha ejecutado, en su orden.',
      partes: estado.escrito.map((_, lugar) => idDeEscrito(lugar)),
    };
  const lugar = estado.escrito.findIndex((_, uno) => idDeEscrito(uno) === id);
  const texto = estado.escrito[lugar];
  if (texto === undefined) return null;
  return {
    ...suelta,
    padre: 'escrito',
    nombre: `Línea ${lugar + 1}`,
    valor: texto === '' ? 'en blanco' : literal(texto),
    explicacion: 'Ya está escrita. Lo que venga después irá debajo.',
  };
}
