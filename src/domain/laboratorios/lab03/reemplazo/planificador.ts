/**
 * Quién pide la siguiente página cuando hay varios procesos, y qué pedirán de aquí al final si nadie
 * interviene. La política óptima necesita saberlo: es la única que mira el futuro.
 *
 * Los procesos se turnan en orden: cada uno hace `turno` peticiones seguidas y cede la vez al siguiente
 * que pueda pedir. Solo pueden pedir los `admitidos` primeros de entre los que no han terminado ni
 * están suspendidos; los demás esperan a que alguno acabe, como en el control de admisión de OSTEP,
 * cap. 22, §22.11.
 */
import type { EstadoDeReemplazo, Pagina, PeticionEnCurso } from './tipos.ts';

export interface Turno {
  readonly indice: number;
  readonly seguidas: number;
}

/** Lo que hace falta saber de cada proceso para decidir a quién le toca. */
interface Agenda {
  readonly hechas: readonly number[];
  readonly suspendidos: readonly boolean[];
  readonly programas: EstadoDeReemplazo['configuracion']['programas'];
  readonly turno: Turno;
  readonly porTurno: number;
  readonly admitidos: number;
}

export interface Pedida {
  readonly indice: number;
  readonly peticion: PeticionEnCurso;
}

function quienPideSegun({
  hechas,
  suspendidos,
  programas,
  turno,
  porTurno,
  admitidos,
}: Agenda): Pedida | null {
  const candidatos: Pedida[] = [];
  programas.forEach(({ proceso, peticiones }, indice) => {
    const siguiente = peticiones[hechas[indice] ?? 0];
    if (candidatos.length >= admitidos || siguiente === undefined || suspendidos[indice] === true) return;
    candidatos.push({
      indice,
      peticion: {
        proceso,
        pagina: siguiente.pagina,
        escritura: siguiente.escritura ?? false,
        orden: (hechas[indice] ?? 0) + 1,
      },
    });
  });
  const actual = candidatos.find(({ indice }) => indice === turno.indice);
  if (actual !== undefined && turno.seguidas < porTurno) return actual;
  return candidatos.find(({ indice }) => indice > turno.indice) ?? candidatos[0] ?? null;
}

const agendaDe = ({ procesos, turno, configuracion }: EstadoDeReemplazo): Agenda => ({
  hechas: procesos.map(({ hechas }) => hechas),
  suspendidos: procesos.map(({ suspendido }) => suspendido),
  programas: configuracion.programas,
  turno,
  porTurno: configuracion.turno,
  admitidos: Math.max(1, configuracion.admitidos),
});

/** El proceso al que le toca y la página que pide; `null` si ninguno puede pedir nada. */
export function quienPide(estado: EstadoDeReemplazo): Pedida | null {
  return quienPideSegun(agendaDe(estado));
}

/** El turno después de que pida el proceso `indice`. */
export function avanzarTurno(turno: Turno, indice: number, porTurno: number): Turno {
  return indice === turno.indice && turno.seguidas < porTurno
    ? { indice, seguidas: turno.seguidas + 1 }
    : { indice, seguidas: 1 };
}

/** Si la página es de un proceso suspendido que la pedirá cuando se reanude. */
export function esperaAReanudarse(
  { procesos, configuracion }: EstadoDeReemplazo,
  { proceso, pagina }: Pagina,
): boolean {
  const indice = procesos.findIndex(({ nombre }) => nombre === proceso);
  const suyo = procesos[indice];
  if (suyo?.suspendido !== true) return false;
  const pendientes = configuracion.programas[indice]?.peticiones.slice(suyo.hechas) ?? [];
  return pendientes.some((peticion) => peticion.pagina === pagina);
}

/** Las páginas que se pedirán de aquí al final, en orden, si el lector no interviene. */
export function futuro(estado: EstadoDeReemplazo): readonly Pagina[] {
  const agenda = agendaDe(estado);
  const hechas = [...agenda.hechas];
  let turno = agenda.turno;
  const paginas: Pagina[] = [];
  for (
    let pedida = quienPideSegun({ ...agenda, hechas, turno });
    pedida !== null;
    pedida = quienPideSegun({ ...agenda, hechas, turno })
  ) {
    const { indice, peticion } = pedida;
    paginas.push({ proceso: peticion.proceso, pagina: peticion.pagina });
    hechas[indice] = (hechas[indice] ?? 0) + 1;
    turno = avanzarTurno(turno, indice, agenda.porTurno);
  }
  return paginas;
}
