/** Lo que se cuenta de cada lectura, y de cada vez que hay que empezar otra vez. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { DATOS } from './motor.ts';
import type { Accion, Dato, Estado, Suceso } from './motor.ts';

export const idDe = (dato: Dato): IdPieza => `dato/${dato.toLowerCase()}`;
const enumerar = new Intl.ListFormat('es', { type: 'conjunction' });

function duda({ dato, version, yaLeidos, cambio }: Extract<Suceso, { tipo: 'duda' }>): string {
  const encuentra = `Lee ${dato} y encuentra una versión de ${String(version)}, dentro del margen.`;
  if (cambio !== null)
    return `${encuentra} Tendría que subir su marca a ${String(version)}, pero ${cambio.dato} cambió en la ${String(cambio.marca)} y había leído la de antes. Tiene que empezar otra vez.`;
  const sube = `No sabe si es de antes, y la da por buena. Sube su marca a ${String(version)}.`;
  if (yaLeidos.length === 0) return `${encuentra} ${sube}`;
  const verbo = yaLeidos.length === 1 ? 'no ha cambiado' : 'no han cambiado';
  return `${encuentra} ${sube} ${enumerar.format(yaLeidos)} ${verbo} hasta ahí.`;
}

function lee({ dato, version, descarta }: Extract<Suceso, { tipo: 'lee' }>): string {
  if (descarta === null) return `Lee ${dato}. La última versión hasta su marca es la de ${String(version)}.`;
  const hay = `Lee ${dato}. Hay una versión de ${String(descarta.marca)}, más allá del margen`;
  if (descarta.eraDeAntes === null) return `${hay}. Es posterior, y se queda con la de ${String(version)}.`;
  const { por, adelanto } = descarta.eraDeAntes;
  return `${hay}, y la toma por posterior. Se equivoca: se escribió ${String(por)} ms antes de que empezara, con un reloj que iba ${String(adelanto)} ms adelantado.`;
}

function texto(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'empieza': {
      const [marca, limite] = [String(suceso.marca), String(suceso.limite)];
      if (suceso.otraVez)
        return `Empieza otra vez, ya con la marca en ${marca}. Sigue dudando hasta el ${limite}.`;
      return suceso.margen === 0
        ? `Empieza con la hora de su nodo, ${marca}. Se fía de los relojes, así que no duda de nada.`
        : `Empieza con la hora de su nodo, ${marca}. Otro reloj puede ir ${String(suceso.margen)} ms por delante, así que duda hasta el ${limite}.`;
    }
    case 'lee':
      return lee(suceso);
    case 'duda':
      return duda(suceso);
    case 'confirma': {
      const { marca, atrasados } = suceso;
      const como = `Confirma. Ha leído los cinco datos como estaban en la ${String(marca)}`;
      return atrasados.length === 0
        ? `${como}.`
        : `${como}, y el de ${enumerar.format(atrasados)} estaba atrasado.`;
    }
    case 'no-procede':
      return 'Ya ha confirmado.';
  }
}

export function narrar(suceso: Suceso): Narracion {
  const piezas = ((): readonly IdPieza[] => {
    switch (suceso.tipo) {
      case 'lee':
        return [idDe(suceso.dato)];
      case 'duda':
        return [idDe(suceso.dato), 'marca', ...(suceso.cambio === null ? [] : [idDe(suceso.cambio.dato)])];
      case 'empieza':
        return ['marca', 'margen', ...(suceso.otraVez ? DATOS.map(idDe) : [])];
      case 'confirma':
      case 'no-procede':
        return ['marca'];
    }
  })();
  return { texto: texto(suceso), piezas };
}

export function describir(_: Accion, { marca, vuelve, leidos, confirmada }: Estado): string {
  if (confirmada) return 'No queda nada que hacer';
  if (marca === null) return 'Empezar la transacción';
  if (vuelve !== null) return 'Empezar otra vez';
  const dato: Dato | undefined = DATOS[leidos.length];
  return dato === undefined ? 'Confirmar' : `Leer ${dato}`;
}
