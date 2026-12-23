/** Cómo se cuenta lo que hace el planificador. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { idDeTarea } from './piezas-de-la-historia.ts';
import { elegida, proximo, type Accion, type Estado, type Quien, type Suceso } from './planificador.ts';

const juntar = (nombres: readonly Quien[]): string => {
  const citados = nombres.map(({ nombre }) => `«${nombre}»`);
  return citados.length < 2
    ? citados.join('')
    : `${citados.slice(0, -1).join(', ')} y ${citados.at(-1) ?? ''}`;
};

function entra({ politica, quien, deja, turno, espera }: Extract<Suceso, { tipo: 'entra' }>): string {
  const llevaba = espera === null || espera === 0 ? '' : `, que llevaba ${espera} ms esperando`;
  const inciso = llevaba === '' ? '' : `${llevaba},`;
  if (politica === 'superbucle') return `El bucle llega a «${quien.nombre}»${inciso} y la llama.`;
  if (deja === null) {
    return espera === null
      ? `Vuelve «${quien.nombre}» y sigue por donde iba.`
      : `Coge el procesador «${quien.nombre}»${llevaba}.`;
  }
  if (turno) {
    return `Le toca el turno a «${quien.nombre}»${espera === null ? ', que sigue por donde iba' : llevaba}.`;
  }
  const sigue = espera === null ? ' y sigue por donde iba' : '';
  return `La tarea «${quien.nombre}»${inciso} le quita el procesador a «${deja.nombre}»${sigue}.`;
}

const MOTIVOS = {
  'menos-urgentes': 'es la más urgente',
  'sin-turnos': 'los turnos entre iguales están apagados',
  cooperativo: 'aquí nadie quita el procesador',
} as const;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'entra':
      return { texto: entra(suceso), piezas: [idDeTarea(suceso.quien.tarea), 'procesador', 'listas'] };
    case 'corre':
      return {
        texto: `Corre «${suceso.quien.nombre}» del ${suceso.desde} al ${suceso.hasta}.`,
        piezas: ['reloj', idDeTarea(suceso.quien.tarea)],
      };
    case 'descansa':
      return {
        texto: `Nadie tiene nada que hacer del ${suceso.desde} al ${suceso.hasta}, y el procesador descansa.`,
        piezas: ['reloj'],
      };
    case 'acaba':
      return {
        texto:
          suceso.atrasadas === 0
            ? `Acaba «${suceso.quien.nombre}» en el ${suceso.ahora} y no tiene nada más que hacer hasta la próxima vez.`
            : `Acaba «${suceso.quien.nombre}» en el ${suceso.ahora}, y todavía tiene ${suceso.atrasadas === 1 ? 'un trabajo atrasado' : `${suceso.atrasadas} trabajos atrasados`}.`,
        piezas: [idDeTarea(suceso.quien.tarea), 'procesador'],
      };
    case 'despierta':
      return {
        texto: `En el ${suceso.ahora} despierta «${suceso.quien.nombre}», que pasa a la lista.`,
        piezas: [idDeTarea(suceso.quien.tarea), 'listas'],
      };
    case 'le-toca':
      return {
        texto: `En el ${suceso.ahora} le toca a «${suceso.quien.nombre}». El bucle la llamará cuando llegue a ella.`,
        piezas: [idDeTarea(suceso.quien.tarea), 'listas'],
      };
    case 'se-acumula':
      return {
        texto: `En el ${suceso.ahora} le vuelve a tocar a «${suceso.quien.nombre}», que no ha acabado lo anterior.`,
        piezas: [`${idDeTarea(suceso.quien.tarea)}/vencidas`],
      };
    case 'fin-de-turno':
      return {
        texto: `Llega el tic del ${suceso.ahora}. A «${suceso.quien.nombre}» se le ha acabado el turno, porque hay otra con su misma prioridad.`,
        piezas: [idDeTarea(suceso.quien.tarea)],
      };
    case 'tic':
      return {
        texto: `Llega el tic del ${suceso.ahora}. ${suceso.espera.length === 1 ? 'Espera' : 'Esperan'} ${juntar(suceso.espera)}, y «${suceso.sigue.nombre}» sigue porque ${MOTIVOS[suceso.motivo]}.`,
        piezas: [idDeTarea(suceso.sigue.tarea)],
      };
    case 'suspendida':
      return {
        texto: `Queda apartada «${suceso.quien.nombre}». No la despertarán ni el reloj ni un aviso.`,
        piezas: [idDeTarea(suceso.quien.tarea), 'suspendidas'],
      };
    case 'reanudada':
      return {
        texto: `Vuelve a la lista «${suceso.quien.nombre}». Lo que le tocaba mientras estuvo apartada se ha perdido.`,
        piezas: [idDeTarea(suceso.quien.tarea), 'suspendidas'],
      };
    case 'ya-suspendida':
      return { texto: `Ya estaba apartada «${suceso.quien.nombre}».` };
    case 'no-estaba-suspendida':
      return { texto: `No hay nada que reanudar, porque «${suceso.quien.nombre}» no estaba apartada.` };
    case 'no-oye':
      return { texto: `El aviso no despierta a «${suceso.quien.nombre}», porque está apartada.` };
    case 'no-existe':
      return { texto: 'No hay ninguna tarea con ese número.' };
    case 'sin-planificador':
      return {
        texto: 'Un superbucle no puede apartar una función: la llama en cada vuelta, esté como esté.',
      };
    case 'nada-que-hacer':
      return { texto: 'Ya no puede ocurrir nada más, porque nada va a cambiar quién tiene el procesador.' };
  }
}

export function describir(accion: Accion, estado: Estado): string {
  const { tareas, actual } = estado;
  if (accion.tipo !== 'seguir') {
    const nombre = tareas[accion.tarea]?.nombre;
    if (nombre === undefined) return 'No hay ninguna tarea con ese número';
    const verbos = {
      avisar: `Llega un aviso para «${nombre}»`,
      suspender: `Se aparta «${nombre}»`,
      reanudar: `Se reanuda «${nombre}»`,
    };
    return verbos[accion.tipo];
  }
  const nueva = elegida(estado);
  if (nueva !== actual && nueva !== null) return `Entra «${tareas[nueva]?.nombre ?? ''}»`;
  const hasta = proximo(estado);
  if (hasta === null) return 'No queda nada por ocurrir';
  return actual === null
    ? `El procesador descansa hasta el ${hasta}`
    : `Corre «${tareas[actual]?.nombre ?? ''}» hasta el ${hasta}`;
}
