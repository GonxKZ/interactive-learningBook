/** Cómo se cuenta cada grupo que se mira, antes de mirarlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cabeOtra, grupoCon, grupoEn } from './corro.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

export function describir(accion: Accion, { enCurso, paso, camino, grupos }: Estado): string {
  switch (accion.tipo) {
    case 'meter':
      return `Meter la clave ${accion.clave}, que empieza en el grupo ${accion.desde}`;
    case 'buscar':
      return `Buscar la clave ${accion.clave}, que empieza en el grupo ${accion.desde}`;
    case 'seguir':
      return enCurso === null
        ? 'Saltar al grupo siguiente'
        : `Saltar al grupo ${grupoEn(paso, enCurso.desde, camino.length)}`;
    case 'cambiar':
      return cabeOtra(grupos[accion.grupo] ?? grupoCon(0))
        ? `Llenar el grupo ${accion.grupo}`
        : `Vaciar seis casillas del grupo ${accion.grupo}`;
  }
}

function loQueHalla({ hace, halla, perdidaEn }: Hecho & { tipo: 'mira' }): string {
  switch (halla) {
    case 'entra':
      return 'Hay sitio, y ahí se queda.';
    case 'esta':
      return 'Ahí está.';
    case 'lleno':
      return hace === 'meter'
        ? 'Está lleno, así que hay que saltar.'
        : 'No está, y no queda ninguna casilla vacía. Pudo irse a otro.';
    case 'corta':
      return perdidaEn === null
        ? 'No está, y queda una casilla vacía. Al meterla se habría quedado en ella, así que no está en la tabla.'
        : `No está, y queda una casilla vacía, así que se deja de buscar. Pero la clave sí está, en el grupo ${perdidaEn}.`;
    case 'no-quedan':
      return 'Era el último que quedaba por mirar.';
  }
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'mira': {
      const llega =
        hecho.salto === 0
          ? `La clave ${hecho.clave} empieza en el grupo ${hecho.grupo}.`
          : `Salta ${hecho.salto === 1 ? 'un grupo' : `${hecho.salto} grupos`} y mira el ${hecho.grupo}.`;
      return `${llega} ${loQueHalla(hecho)}`;
    }
    case 'cambia':
      return hecho.lleno
        ? `El grupo ${hecho.grupo} se llena.`
        : `Se vacían seis casillas del grupo ${hecho.grupo} sin dejar marca.`;
    case 'a-medias':
      return 'Antes hay que acabar con la clave que está en marcha.';
    case 'nada-en-marcha':
      return 'No hay ninguna clave en marcha.';
    case 'no-hay-grupo':
      return 'Los grupos van del 0 al 7.';
    case 'ya-dentro':
      return `La clave ${hecho.clave} ya está en la tabla.`;
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
