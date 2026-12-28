/** Cómo se llama cada tarea, qué se cuenta en cada paso y qué dice el botón. */
import type { Accion, Estado } from './motor.ts';

export interface Nombre {
  readonly nombre: string;
  /** En una palabra, para que quepa en su ficha. */
  readonly corto: string;
  readonly plural: boolean;
}

export const NOMBRES: readonly Nombre[] = [
  { nombre: 'las patatas', corto: 'patatas', plural: true },
  { nombre: 'el huevo', corto: 'huevo', plural: false },
  { nombre: 'la salsa', corto: 'salsa', plural: false },
];

const nombreDe = (numero: number): Nombre =>
  NOMBRES[numero] ?? { nombre: 'la tarea', corto: 'tarea', plural: false };

/** «de las patatas», «del huevo». */
export const deQuien = (numero: number): string =>
  `de ${nombreDe(numero).nombre}`.replace(/^de el /u, 'del ');
const aQuien = (numero: number): string => `a ${nombreDe(numero).nombre}`.replace(/^a el /u, 'al ');

function contarLoQueContesta({ tareas, guarda }: Estado, numero: number): string {
  const tarea = tareas[numero];
  const { nombre } = nombreDe(numero);
  if (tarea?.haSonado === true)
    return `El temporizador ya ha sonado. Sigue detrás del \`await\`, escribe «${nombre}: listo» y contesta \`Ready\`.`;
  const contesta = `Escribe «${nombre}: al fuego» y llega al \`await\`. Faltan ${tarea?.espera ?? 0} ms, así que contesta \`Pending\``;
  return guarda
    ? `${contesta}, y el temporizador se guarda el despertador.`
    : `${contesta}, pero nadie se guarda el despertador. Era lo único que conservaba la tarea, que se destruye a medias.`;
}

/** Lo que ocurre al aplicar una acción que se puede aplicar. */
export function contar(antes: Estado, accion: Accion): string {
  switch (accion.tipo) {
    case 'preguntar': {
      const [numero = 0] = antes.cola;
      const saca = `Saca de la cola ${nombreDe(numero).nombre}`;
      return antes.tareas[numero]?.preguntas === 0
        ? `${saca} y llama a \`poll\`. El futuro estaba sin empezar.`
        : `${saca} y vuelve a llamar a \`poll\`.`;
    }
    case 'contestar':
      return contarLoQueContesta(antes, antes.preguntando ?? 0);
    case 'sonar': {
      const { nombre, plural } = nombreDe(accion.tarea);
      const cuando = antes.tareas[accion.tarea]?.suena ?? 0;
      const avisa = `el hilo del temporizador llama a \`wake\`, y ${nombre} ${plural ? 'vuelven' : 'vuelve'} a la cola.`;
      return cuando > antes.ahora
        ? `La cola está vacía y el ejecutor duerme. A los ${cuando} ms, ${avisa}`
        : `En ese mismo instante, ${avisa}`;
    }
    case 'acabar':
      return 'No queda ninguna tarea ni ningún despertador, así que ya nadie puede llenar la cola. El ejecutor acaba.';
  }
}

export function loQueToca(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'preguntar':
      return estado.cola[0] === undefined ? 'Preguntar' : `Preguntar ${aQuien(estado.cola[0])}`;
    case 'contestar':
      return 'Que conteste';
    case 'sonar': {
      const { nombre, plural } = nombreDe(accion.tarea);
      const suena = `${plural ? 'suenen' : 'suene'} ${nombre}`;
      return (estado.tareas[accion.tarea]?.suena ?? 0) > estado.ahora
        ? `Dormir hasta que ${suena}`
        : `Que ${suena}`;
    }
    case 'acabar':
      return 'Acabar';
  }
}
