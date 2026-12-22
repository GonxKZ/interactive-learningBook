/**
 * Los atributos que hacen tocable un dibujo. Los reparte la vista con `pieza(id)` y `relacion(a, b)`; aquí
 * se calculan, para que todas las simulaciones respondan igual al dedo, al teclado y al lector de pantalla.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import type { Examinador } from '#aplicacion/laboratorio/examen.ts';
import type { Instante } from '#aplicacion/laboratorio/reproductor.ts';
import type { AtributosDePieza, AtributosDeRelacion } from './vista.ts';

export interface Atencion {
  /** La pieza cuya ficha está abierta. */
  readonly elegida: IdPieza | null;
  readonly senalada: IdPieza | null;
}

export const SIN_ATENCION: Atencion = { elegida: null, senalada: null };

interface Repartidor {
  readonly pieza: (id: IdPieza) => AtributosDePieza;
  readonly relacion: (desde: IdPieza, hacia: IdPieza) => AtributosDeRelacion;
}

const marca = (puesta: boolean): '' | undefined => (puesta ? '' : undefined);

/** Lo que hay dentro de un botón no existe para el lector de pantalla, así que una pieza con partes no lo es. */
const papelDe = (viva: PiezaViva | null): 'button' | 'group' =>
  viva !== null && viva.partes.length > 0 ? 'group' : 'button';

/** Quita las marcas del texto de los datos: el lector de pantalla lee el nombre, no los acentos graves. */
export const sinMarcas = (texto: string): string =>
  analizarMarcado(texto)
    .fragmentos.map((uno) => (uno.clase === 'termino' ? (uno.texto ?? uno.id) : uno.texto))
    .join('');

export function repartir<Configuracion, Estado, Accion, Suceso>(
  examinador: Examinador<Estado>,
  { estado, anterior }: Instante<Configuracion, Estado, Accion, Suceso>,
  { elegida, senalada }: Atencion,
  medio: 'pantalla' | 'papel',
): Repartidor {
  const vinculos = [elegida, senalada].flatMap((id) => (id === null ? [] : examinador.vinculos(estado, id)));
  // Una pieza de otra lámina puede llamarse como una de aquí, y no es la misma.
  const vecinas = new Set(
    vinculos.filter(({ relacion }) => relacion.enLamina === undefined).map(({ otra }) => otra),
  );
  const enPantalla = medio === 'pantalla';
  return {
    pieza: (id) => {
      const viva = examinador.examinar(estado, id);
      return {
        'data-pieza': id,
        'data-elegida': marca(elegida === id),
        'data-senalada': marca(senalada === id),
        'data-cambiada': marca(anterior !== null && examinador.haCambiado(anterior, estado, id)),
        'data-vecina': marca(vecinas.has(id)),
        role: enPantalla ? papelDe(viva) : undefined,
        tabIndex: enPantalla ? -1 : undefined,
        'aria-label': enPantalla && viva !== null ? sinMarcas(`${viva.nombre}: ${viva.valor}`) : undefined,
      };
    },
    relacion: (desde, hacia) => ({
      'data-relacion': `${desde} ${hacia}`,
      'data-desde': desde,
      'data-hacia': hacia,
      'data-encendida': marca(
        [elegida, senalada].some((id) => id !== null && (id === desde || id === hacia)),
      ),
    }),
  };
}
