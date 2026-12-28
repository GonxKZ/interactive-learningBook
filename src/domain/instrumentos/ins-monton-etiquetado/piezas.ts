/** Lo que el lector puede señalar: cada bloque, los fotogramas en vuelo y las dos cuentas del ejemplo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { BLOQUES, ocupados } from './motor.ts';
import type { Estado } from './motor.ts';
import { idDe } from './relato.ts';

export const piezas = (): readonly IdPieza[] => [
  ...Array.from({ length: BLOQUES }, (_, cual) => idDe(cual)),
  'vuelo',
  'ocupados',
  'cerrojo',
];

type Suya = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

function deUnBloque({ bloques, pisado }: Estado, cual: number): Suya | null {
  if (cual >= bloques.length) return null;
  const nombre = `El bloque ${String(cual)}`;
  const suyo = bloques[cual];
  if (suyo === null || suyo === undefined)
    return {
      nombre,
      valor: 'libre',
      explicacion: 'Son 2 MiB que puede recibir cualquier hilo, para cualquier fotograma.',
    };
  const { etiqueta, loUsa, hilo, aMedias } = suyo;
  const quien = `Lo pidió el hilo ${String(hilo)}.`;
  if (pisado?.bloque === cual && pisado.es === loUsa)
    return {
      nombre,
      valor: String(etiqueta),
      explicacion: `${quien} El fotograma ${String(pisado.era)} no había terminado con él, y se va a encontrar con datos de otro.`,
    };
  return {
    nombre,
    valor: String(etiqueta),
    explicacion:
      etiqueta === loUsa
        ? `${quien} ${aMedias ? 'Le sobra casi todo, porque a su hilo no le hizo falta más.' : 'Está lleno.'} Se irá con todos los del ${String(etiqueta)}.`
        : `${quien} Lo usa el fotograma ${String(loUsa)}, pero lleva la etiqueta del ${String(etiqueta)}, y se irá cuando se vayan los de ese.`,
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, fotograma, liberado, maximo, cerrojo, peticiones } = estado;
  const ficha = ((): Suya | null => {
    switch (id) {
      case 'vuelo': {
        const vivos = Array.from({ length: fotograma - liberado }, (_, cual) => String(liberado + 1 + cual));
        return {
          nombre: 'Fotogramas en vuelo',
          valor: vivos.length === 0 ? 'ninguno' : vivos.join(', '),
          explicacion: `Los que tienen bloques que alguien puede estar leyendo. Se permite${configuracion.enVuelo === 1 ? ' uno' : `n ${String(configuracion.enVuelo)}`} a la vez.`,
        };
      }
      case 'ocupados': {
        const ahora = ocupados(estado);
        return {
          nombre: 'Bloques ocupados',
          valor: `${String(ahora)}, ${String(2 * ahora)} MiB`,
          explicacion: `Lo más que ha habido son ${String(maximo)}. En cuanto se llega a los que se permiten en vuelo, ya no crece.`,
        };
      }
      case 'cerrojo':
        return {
          nombre: 'Veces el cerrojo',
          valor: String(cerrojo),
          explicacion: `Una por cada bloque que se pide y otra por cada etiqueta que se libera. Mientras tanto se ha pedido memoria ${numeroEscrito(peticiones)} veces.`,
        };
      default: {
        const [, cual] = /^bloque\/(0|[1-9]\d?)$/u.exec(id) ?? [];
        return cual === undefined ? null : deUnBloque(estado, Number(cual));
      }
    }
  })();
  return ficha === null ? null : { id, padre: null, ...ficha, partes: [], relaciones: [] };
}
