/** Cómo se cuenta lo que hace cada uno cuando le toca, antes y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { losSuyos, PLANES, turnoDe } from './mesa.ts';
import type { NombreDePlan, Turno } from './mesa.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

export const COMO_SE_LLAMA: Readonly<Record<NombreDePlan, string>> = {
  izquierdo: 'Primero el izquierdo',
  'uno-al-reves': 'Uno, al revés',
  numerados: 'Palillos numerados',
  'una-silla-menos': 'Una silla menos',
  'lo-suelta': 'O lo suelta',
  'por-turno': 'Numerados y por turno',
};

/** El verbo de lo que haría uno si le tocara ahora. */
export function queHaria({ que, palillo }: Turno): string {
  switch (que) {
    case 'se-sienta':
      return 'se sienta';
    case 'espera':
      return palillo === null ? 'busca silla' : 'mira';
    case 'coge':
    case 'pide':
    case 'suelta':
    case 'come':
      return que;
  }
}

export function describir({ quien }: Accion, estado: Estado): string {
  const turno = turnoDe(estado, quien, estado.plan);
  const cual = turno.palillo === null ? '' : ` el palillo ${turno.palillo}`;
  return `El ${quien} ${queHaria(turno)}${cual}`;
}

function alCoger({ quien, palillo, plan }: Suceso): string {
  const [primero, segundo] = losSuyos(quien, plan);
  return palillo === primero
    ? `El ${quien} coge el palillo ${primero}. Le falta el ${segundo}.`
    : `El ${quien} coge el palillo ${segundo} y ya tiene los dos.`;
}

function alEsperar({ quien, palillo, delante, plan }: Suceso): string {
  if (palillo === null)
    return `El ${quien} se queda de pie. Hay ${PLANES[plan].sillas} sillas y están ocupadas.`;
  return PLANES[plan].porTurno
    ? `El ${quien} ya tiene pedido el palillo ${palillo}, y antes va el ${String(delante)}. Sigue esperando.`
    : `El ${quien} mira el palillo ${palillo}, que lo tiene el ${String(delante)}. No puede hacer nada.`;
}

function contar(suceso: Suceso): string {
  const { quien, que, palillo, delante, plan } = suceso;
  switch (que) {
    case 'se-sienta':
      return `El ${quien} se sienta. Va a empezar por el palillo ${losSuyos(quien, plan)[0]}.`;
    case 'coge':
      return alCoger(suceso);
    case 'pide':
      return `El ${quien} pide el palillo ${String(palillo)}, que es ahora del ${String(delante)}. Será el siguiente.`;
    case 'suelta':
      return `El ${quien} ve que el otro lo tiene el ${String(delante)}, y suelta el ${String(palillo)}.`;
    case 'come':
      return `El ${quien} come, deja los dos palillos en la mesa y se va a pensar.`;
    case 'espera':
      return alEsperar(suceso);
  }
}

export const narrar = (suceso: Suceso): Narracion => ({
  texto: suceso.seParan
    ? `${contar(suceso)} Cada uno tiene un palillo y espera el de su vecino, y ya no puede moverse nadie.`
    : contar(suceso),
  piezas: suceso.piezas,
});
