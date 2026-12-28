/** Cómo se llama cada tarea, qué se cuenta en cada paso y qué dice el botón. */
import type { Accion, Estado } from './ejecutor.ts';
import { NOMBRES } from './nombres.ts';
import type { Nombre } from './nombres.ts';

const nombreDe = (numero: number): Nombre =>
  NOMBRES[numero] ?? { nombre: 'la tarea', letra: 'T', plural: false };
const conMayuscula = (texto: string): string => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

/** «de las patatas», «del huevo». */
export const deQuien = (numero: number): string =>
  `de ${nombreDe(numero).nombre}`.replace(/^de el /u, 'del ');
const aQuien = (numero: number): string => `a ${nombreDe(numero).nombre}`.replace(/^a el /u, 'al ');
const vuelve = (numero: number): string => {
  const { nombre, plural } = nombreDe(numero);
  return `${nombre} ${plural ? 'vuelven' : 'vuelve'} a la cola.`;
};

function contarLoQueContesta({ tareas }: Estado, numero: number): string {
  const { nombre, plural } = nombreDe(numero);
  const tarea = tareas[numero];
  if (tarea === undefined) return 'No contesta nadie.';
  if (tarea.futuro === 'acabado')
    return `${conMayuscula(nombre)} ya ${plural ? 'habían' : 'había'} acabado. El ejecutor lo ve y no hace nada.`;
  if (tarea.haSonado)
    return `El temporizador ya ha sonado. Sigue detrás del \`await\`, escribe «${nombre}: listo» y contesta \`Ready\`.`;
  if (tarea.suena !== null)
    return 'El temporizador no ha sonado todavía, así que contesta `Pending` otra vez.';
  const contesta = `Escribe «${nombre}: al fuego» y llega al \`await\`. Faltan ${tarea.espera} ms, así que contesta \`Pending\``;
  return tarea.seLoGuarda
    ? `${contesta}, y el temporizador se guarda el despertador.`
    : `${contesta}, pero nadie se guarda el despertador.`;
}

function contarQueSuena({ tareas, ahora }: Estado, numero: number): string {
  const cuando = tareas[numero]?.suena ?? 0;
  if (tareas[numero]?.conDespertador !== true)
    return `A los ${cuando} ms acaba la espera ${deQuien(numero)}. Como nadie tiene su despertador, el ejecutor no se entera.`;
  const avisa = `el hilo del temporizador llama a \`wake\`, y ${vuelve(numero)}`;
  return cuando > ahora
    ? `La cola está vacía y el ejecutor duerme. A los ${cuando} ms, ${avisa}`
    : `En ese mismo instante, ${avisa}`;
}

/** Lo que ocurre al aplicar una acción que se puede aplicar. */
export function contar(antes: Estado, accion: Accion): string {
  switch (accion.tipo) {
    case 'preguntar': {
      const numero = antes.cola[0]?.tarea ?? 0;
      const saca = `Saca de la cola ${nombreDe(numero).nombre}`;
      return antes.tareas[numero]?.preguntas === 0
        ? `${saca} y llama a \`poll\`. El futuro estaba sin empezar.`
        : `${saca} y vuelve a llamar a \`poll\`.`;
    }
    case 'contestar':
      return contarLoQueContesta(antes, antes.atiende?.tarea ?? 0);
    case 'sonar':
      return contarQueSuena(antes, accion.tarea);
    case 'avisar':
      return `Alguien que tiene una copia del despertador llama a \`wake\`, y ${vuelve(accion.tarea)}`;
    case 'acabar':
      return 'Han acabado todas. El ejecutor sale de su bucle.';
  }
}

export function loQueToca(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'preguntar':
      return estado.cola[0] === undefined ? 'Preguntar' : `Preguntar ${aQuien(estado.cola[0].tarea)}`;
    case 'contestar':
      return 'Que conteste';
    case 'sonar': {
      const { nombre, plural } = nombreDe(accion.tarea);
      const suena = `${plural ? 'suenen' : 'suene'} ${nombre}`;
      return (estado.tareas[accion.tarea]?.suena ?? 0) > estado.ahora
        ? `Dormir hasta que ${suena}`
        : `Que ${suena}`;
    }
    case 'avisar':
      return `Avisar ${aQuien(accion.tarea)}`;
    case 'acabar':
      return 'Acabar';
  }
}
