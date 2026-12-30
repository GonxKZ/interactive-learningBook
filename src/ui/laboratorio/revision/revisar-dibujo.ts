/** Lo que se comprueba en un solo dibujo, comparándolo con el estado que enseña. */
import type { Examinador } from '#aplicacion/laboratorio/examen.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { AtributosDePieza } from '../vista.ts';
import type { Anotar } from './defectos.ts';
import type { Elemento } from './dibujado.ts';

interface Dibujado<Estado> {
  readonly examinador: Examinador<Estado>;
  readonly estado: Estado;
  readonly elementos: readonly Elemento[];
  readonly medio: 'pantalla' | 'papel';
  /** Lo que ha repartido el banco para cada pieza. */
  readonly pieza: (id: IdPieza) => AtributosDePieza;
  /** En qué pieza cerrada está otra, si no se ve hasta abrirla. */
  readonly guardadaEn: (id: IdPieza) => IdPieza | null;
}

const CONTROLES = new Set(['button', 'input', 'select', 'textarea', 'a']);

/** Las cajas en las que está guardada una pieza, de dentro afuera, hasta la primera que se dibuja. */
function cajasDe(
  id: IdPieza,
  guardadaEn: (id: IdPieza) => IdPieza | null,
  seDibuja: (id: IdPieza) => boolean,
): readonly IdPieza[] {
  const cajas: IdPieza[] = [];
  for (let caja = guardadaEn(id); caja !== null && !cajas.includes(caja); caja = guardadaEn(caja)) {
    cajas.push(caja);
    if (seDibuja(caja)) break;
  }
  return cajas;
}

function revisarPiezas<Estado>(
  { examinador, estado, elementos, pieza, guardadaEn }: Dibujado<Estado>,
  anotar: (mensaje: string) => void,
): void {
  const dibujadas = Map.groupBy(
    elementos.filter(({ atributos }) => atributos.has('data-pieza')),
    ({ atributos }) => atributos.get('data-pieza') ?? '',
  );
  for (const { id, nombre } of examinador.todas(estado)) {
    if (dibujadas.has(id)) continue;
    const caja = cajasDe(id, guardadaEn, (otra) => dibujadas.has(otra)).at(-1);
    if (caja !== undefined && dibujadas.has(caja)) continue;
    const dondeEsta = caja === undefined ? '' : `. Está guardada en «${caja}», que tampoco se dibuja`;
    anotar(`No se dibuja «${id}» (${nombre}), que existe${dondeEsta}`);
  }
  for (const [id, suyos] of dibujadas) {
    if (examinador.examinar(estado, id) === null) {
      anotar(`Se dibuja «${id}», y en este estado no existe esa pieza`);
      continue;
    }
    if (suyos.length > 1) {
      anotar(
        `«${id}» está en ${suyos.length} elementos, y pieza('${id}') va en uno: el banco mueve solo uno`,
      );
    }
    const { role, tabIndex, 'aria-label': nombre } = pieza(id);
    const reparte = { role, tabindex: tabIndex?.toString(), 'aria-label': nombre };
    const cambiados = Object.entries(reparte).filter(
      ([atributo, valor]) => suyos[0]?.atributos.get(atributo) !== valor,
    );
    if (cambiados.length > 0) {
      const cuales = cambiados.map(([atributo]) => atributo).join(', ');
      anotar(`El elemento de «${id}» no conserva lo que reparte pieza('${id}'): ${cuales}`);
    }
  }
}

function revisarRelaciones<Estado>(
  { examinador, estado, elementos }: Dibujado<Estado>,
  anotar: (mensaje: string) => void,
): void {
  for (const { atributos } of elementos) {
    if (!atributos.has('data-relacion')) continue;
    const desde = atributos.get('data-desde') ?? '';
    const hacia = atributos.get('data-hacia') ?? '';
    const suyas = examinador.examinar(estado, desde)?.relaciones ?? [];
    if (!suyas.some((una) => una.hacia === hacia && una.enLamina === undefined)) {
      anotar(`Se dibuja una flecha de «${desde}» a «${hacia}» que «${desde}» no declara`);
    }
  }
}

function revisarValores(elementos: readonly Elemento[], anotar: (mensaje: string) => void): void {
  const vistas = new Set<string>();
  for (const { atributos, pieza, empiezaPorTexto } of elementos) {
    if (!atributos.has('data-valor')) continue;
    if (pieza === null) {
      anotar('Hay un data-valor fuera de todas las piezas');
      continue;
    }
    if (vistas.has(pieza)) anotar(`«${pieza}» tiene más de un data-valor`);
    else if (!empiezaPorTexto) anotar(`El data-valor de «${pieza}» no empieza por un texto`);
    vistas.add(pieza);
  }
}

export function revisarDibujo<Estado>(dibujado: Dibujado<Estado>, donde: string, anotar: Anotar): void {
  const { elementos, medio, pieza } = dibujado;
  revisarPiezas(dibujado, (mensaje) => {
    anotar('piezas', donde, mensaje);
  });
  revisarRelaciones(dibujado, (mensaje) => {
    anotar('relaciones', donde, mensaje);
  });
  revisarValores(elementos, (mensaje) => {
    anotar('valores', donde, mensaje);
  });
  for (const { etiqueta, atributos, texto, dentroDe } of elementos) {
    const mando = CONTROLES.has(etiqueta);
    // Lo que hay dentro de un botón no existe para el lector de pantalla.
    if (dentroDe !== null && (mando || atributos.has('data-pieza')) && pieza(dentroDe).role === 'button') {
      const que = mando ? `un <${etiqueta}>` : `«${atributos.get('data-pieza') ?? ''}»`;
      anotar(
        'piezas',
        donde,
        `Dentro de «${dentroDe}», que no tiene partes, está ${que}: no se llega con el teclado`,
      );
    }
    if (!mando) continue;
    if (medio === 'papel') {
      anotar('papel', donde, `Queda un <${etiqueta}> en papel, donde no hay nada que pulsar`);
      continue;
    }
    // El nombre de un campo puede estar en su <label>. Eso lo mira axe, en Chrome.
    const conNombre = etiqueta === 'input' || etiqueta === 'select' || etiqueta === 'textarea';
    const nombres = ['aria-label', 'aria-labelledby', 'title'].map((uno) => atributos.get(uno) ?? '');
    if (!conNombre && [...nombres, texto].every((nombre) => nombre.trim() === '')) {
      anotar('controles', donde, `Un <${etiqueta}> no dice qué hace: le falta texto o aria-label`);
    }
  }
}

const idsDe = (elementos: readonly Elemento[]): readonly string[] =>
  elementos.flatMap(({ atributos }) => atributos.get('id') ?? []);

/** Compara el mismo dibujo puesto en dos sitios de la página: los `id` no pueden coincidir. */
export function revisarIdentificadores(
  uno: readonly Elemento[],
  otro: readonly Elemento[],
  donde: string,
  anotar: Anotar,
): void {
  const ids = idsDe(uno);
  const enElOtro = new Set(idsDe(otro));
  for (const [lugar, id] of ids.entries()) {
    if (ids.indexOf(id) !== lugar) {
      anotar('identificadores', donde, `El id «${id}» está dos veces en el dibujo`);
    } else if (enElOtro.has(id)) {
      anotar(
        'identificadores',
        donde,
        `El id «${id}» está escrito a mano y se repite si la vista sale dos veces en la página. Hazlo con useId`,
      );
    }
  }
}
