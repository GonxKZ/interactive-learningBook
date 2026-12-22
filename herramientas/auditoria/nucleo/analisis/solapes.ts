/**
 * Textos y controles que ocupan el mismo sitio.
 *
 * Se compara la tinta, no la caja de la línea: dos rótulos cuyas cajas se tocan por el aire que la letra
 * deja encima y debajo no chocan, y dos cuya tinta comparte dos píxeles sí.
 *
 * No se comparan:
 * - Trozos del mismo flujo: las líneas de un párrafo con interlineado apretado se tocan por decisión.
 * - Lo que está en la capa superior con lo que no: una ficha abierta tapa la página a propósito.
 * - Lo fijo con lo que se desplaza: eso lo decide `fijos.ts`, que sabe si el lector puede apartarlo.
 * - Las piezas de un dibujo: su caja no es su forma, y las mide `cruces` con la geometría real.
 * - Lo que ha quedado fuera de la vista en algo que se desplaza con lo que hay fuera de ello.
 */
import { area, interseccion, union } from '../caja.ts';
import type { Caja } from '../caja.ts';
import type { Defecto, Implicado } from '../defectos.ts';
import { cifra, fragmento } from '../formato.ts';
import type { Control, Desplazable, Instantanea, TrozoDeTexto } from '../instantanea.ts';
import { loQueAsoma } from './desplazados.ts';

/** Píxeles en común, en las dos direcciones, para que dos tintas cuenten como un choque. */
const MINIMO = 2;

interface Mancha {
  readonly caja: Caja;
  readonly desplazables: readonly Desplazable[];
}

const manchaDe = ({ tinta, desplazables }: TrozoDeTexto): Mancha => ({ caja: tinta, desplazables });

function cruce(a: Mancha, b: Mancha): Caja | null {
  const deA = loQueAsoma(a.caja, a, b);
  const deB = loQueAsoma(b.caja, b, a);
  const comun = deA === null || deB === null ? null : interseccion(deA, deB);
  return comun !== null && comun.ancho >= MINIMO && comun.alto >= MINIMO ? comun : null;
}

const mismaCapa = (
  a: Pick<TrozoDeTexto, 'fijo' | 'enCapaSuperior'>,
  b: Pick<TrozoDeTexto, 'fijo' | 'enCapaSuperior'>,
): boolean => a.fijo === b.fijo && a.enCapaSuperior === b.enCapaSuperior;

/** Un choque entre dos elementos, acumulado sobre todos sus trozos. */
interface Choque {
  readonly a: number;
  readonly b: number;
  readonly cajasA: Caja[];
  readonly cajasB: Caja[];
  readonly comunes: Caja[];
  readonly nombreA: string;
  readonly nombreB: string;
}

class Choques {
  readonly #porPareja = new Map<string, Choque>();

  anotar(
    a: number,
    cajaA: Caja,
    nombreA: string,
    b: number,
    cajaB: Caja,
    nombreB: string,
    comun: Caja,
  ): void {
    const clave = `${a}:${b}`;
    const choque = this.#porPareja.get(clave) ?? {
      a,
      b,
      cajasA: [],
      cajasB: [],
      comunes: [],
      nombreA,
      nombreB,
    };
    choque.cajasA.push(cajaA);
    choque.cajasB.push(cajaB);
    choque.comunes.push(comun);
    this.#porPareja.set(clave, choque);
  }

  defectos(instantanea: Instantanea): readonly Defecto[] {
    const implicado = (elemento: number, cajas: readonly Caja[]): Implicado => {
      const medido = instantanea.elementos[elemento];
      return {
        elemento,
        selector: medido?.selector ?? '?',
        descripcion: medido?.descripcion ?? '?',
        caja: union(cajas),
      };
    };
    return [...this.#porPareja.values()].map((choque) => {
      const [mayor] = [...choque.comunes].sort((x, y) => area(y) - area(x));
      const medida = mayor === undefined ? '' : `${cifra(mayor.ancho)} × ${cifra(mayor.alto)} px`;
      const donde =
        choque.comunes.length === 1
          ? `: ${medida} en común`
          : ` en ${choque.comunes.length} sitios; el mayor, de ${medida}`;
      return {
        clase: 'solape',
        mensaje: `${choque.nombreA} y ${choque.nombreB} se pisan${donde}`,
        implicados: [implicado(choque.a, choque.cajasA), implicado(choque.b, choque.cajasB)],
      };
    });
  }
}

/** Controles que contienen a este, de dentro afuera. */
function antepasados(controles: ReadonlyMap<number, Control>, elemento: number | null): readonly number[] {
  const cadena: number[] = [];
  for (let actual = elemento; actual !== null; actual = controles.get(actual)?.dentroDe ?? null) {
    if (cadena.includes(actual)) break;
    cadena.push(actual);
  }
  return cadena;
}

export function solapes(instantanea: Instantanea): readonly Defecto[] {
  const { textos, elementos } = instantanea;
  const controles = instantanea.controles.filter((control) => !control.enSvg);
  const porElemento = new Map(controles.map((control) => [control.elemento, control]));
  const nombreDeTexto = (trozo: TrozoDeTexto): string => `«${fragmento(trozo.texto)}»`;
  const nombreDeControl = (control: Control): string => elementos[control.elemento]?.descripcion ?? '?';
  const choques = new Choques();

  const controlesQueChocan = new Set<string>();
  for (const [i, a] of controles.entries()) {
    for (const b of controles.slice(i + 1)) {
      if (a.grupo === b.grupo || !mismaCapa(a, b)) continue;
      if (antepasados(porElemento, a.dentroDe).includes(b.elemento)) continue;
      if (antepasados(porElemento, b.dentroDe).includes(a.elemento)) continue;
      const comun = cruce(a, b);
      if (comun === null) continue;
      controlesQueChocan.add(`${a.elemento}:${b.elemento}`).add(`${b.elemento}:${a.elemento}`);
      choques.anotar(a.elemento, a.caja, nombreDeControl(a), b.elemento, b.caja, nombreDeControl(b), comun);
    }
  }
  const yaContado = (de: number | null, otro: number | null): boolean =>
    de !== null && otro !== null && controlesQueChocan.has(`${de}:${otro}`);

  // Barrido de arriba abajo: un trozo que empieza por debajo de otro ya no puede alcanzarlo.
  const ordenados = [...textos].sort((x, y) => x.tinta.y - y.tinta.y);
  for (const [i, a] of ordenados.entries()) {
    for (let j = i + 1; j < ordenados.length; j += 1) {
      const b = ordenados[j];
      if (b === undefined || b.tinta.y >= a.tinta.y + a.tinta.alto) break;
      if (a.grupo === b.grupo || a.elemento === b.elemento || !mismaCapa(a, b)) continue;
      if (yaContado(a.control, b.control)) continue;
      const comun = cruce(manchaDe(a), manchaDe(b));
      if (comun === null) continue;
      const [primero, segundo] = a.elemento < b.elemento ? [a, b] : [b, a];
      choques.anotar(
        primero.elemento,
        primero.tinta,
        nombreDeTexto(primero),
        segundo.elemento,
        segundo.tinta,
        nombreDeTexto(segundo),
        comun,
      );
    }
  }

  for (const trozo of textos) {
    const propios = antepasados(porElemento, trozo.control);
    for (const control of controles) {
      if (propios.includes(control.elemento) || control.grupo === trozo.grupo || !mismaCapa(trozo, control))
        continue;
      if (trozo.enSvg || yaContado(trozo.control, control.elemento)) continue;
      const comun = cruce(manchaDe(trozo), control);
      if (comun === null) continue;
      choques.anotar(
        trozo.elemento,
        trozo.tinta,
        nombreDeTexto(trozo),
        control.elemento,
        control.caja,
        nombreDeControl(control),
        comun,
      );
    }
  }
  return choques.defectos(instantanea);
}
