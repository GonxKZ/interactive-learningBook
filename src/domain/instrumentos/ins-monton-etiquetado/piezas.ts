/** Lo que el lector puede señalar: cada bloque, los fotogramas en vuelo, lo que lee la GPU y las dos cuentas del ejemplo. */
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
  'gpu',
];

type Suya = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

function deUnBloque({ bloques, pisado, liberado }: Estado, cual: number): Suya | null {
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
      explicacion: `${quien} El fotograma ${String(pisado.era)} no había terminado con él, y ${
        liberado < pisado.era
          ? 'se va a encontrar con datos de otro.'
          : `al dibujarlo la GPU ha leído aquí lo del ${String(pisado.es)}.`
      }`,
    };
  return {
    nombre,
    valor: String(etiqueta),
    explicacion:
      etiqueta === loUsa
        ? `${quien} ${aMedias ? 'Le sobran unas cuatro quintas partes, porque a su hilo no le hizo falta más.' : 'Está lleno.'} Se irá con todos los del ${String(etiqueta)}.`
        : `${quien} Lo usa el fotograma ${String(loUsa)}, pero lleva la etiqueta del ${String(etiqueta)}, y se irá cuando se vayan los de ese.`,
  };
}

function loQueLeeLaGpu({ leido }: Estado): Suya {
  const nombre = 'Ha leído la GPU';
  if (leido === null)
    return {
      nombre,
      valor: 'nada todavía',
      explicacion:
        'Al dibujar un fotograma lee todos sus bloques. Hasta entonces no los puede tocar nadie más.',
    };
  const { fotograma, suyos, ajeno } = leido;
  const cual = String(fotograma);
  return {
    nombre,
    valor: `${String(suyos)} del ${cual}${ajeno === null ? '' : ` y 1 del ${String(ajeno.de)}`}`,
    explicacion:
      ajeno === null
        ? `Los ${String(suyos)} bloques del ${cual} estaban como él los dejó.`
        : `Los del ${cual} eran ${String(suyos + 1)}, y en el bloque ${String(ajeno.bloque)} ya había escrito el ${String(ajeno.de)}. La GPU no puede saberlo, y lo dibuja igual.`,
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
          // Con el primer fotograma a medias no se sabe cuántas van.
          explicacion: `Una por cada bloque que se pide y otra por cada etiqueta que se libera.${
            peticiones === 0 ? '' : ` Mientras tanto se ha pedido memoria ${numeroEscrito(peticiones)} veces.`
          }`,
        };
      case 'gpu':
        return loQueLeeLaGpu(estado);
      default: {
        const [, cual] = /^bloque\/(0|[1-9]\d?)$/u.exec(id) ?? [];
        return cual === undefined ? null : deUnBloque(estado, Number(cual));
      }
    }
  })();
  return ficha === null ? null : { id, padre: null, ...ficha, partes: [], relaciones: [] };
}
