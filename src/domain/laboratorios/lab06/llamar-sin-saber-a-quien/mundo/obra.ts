/**
 * Lo que tienen en común las cuatro memorias: bloques con sus palabras, código, y objetos colocados
 * según un plano. Cada lenguaje pone sus reglas en su archivo.
 */
import type { IdPieza } from '../../../../compartido/identificadores.ts';
import { octetosDeEntero, octetosDeReal } from '../../comun/bytes.ts';
import { FIGURAS } from '../../comun/figuras.ts';
import type { Figura, TipoDeFigura } from '../../comun/figuras.ts';
import type { Bloque, Formato, Funcion, Mundo, Palabra, Visita } from '../tipos.ts';

export interface Region {
  /** Dónde empieza el montón, el código y las tablas. */
  readonly monton: number;
  readonly codigo: number;
  readonly tablas: number;
}

/** De un bloque de código al siguiente. El enlazador los pone seguidos, alineados a dieciséis. */
const ENTRE_FUNCIONES = 0x20;

type Contenido =
  | { readonly entero: number }
  | { readonly real: number }
  /** La dirección de otra pieza de la franja, por su nombre corto, con lo que haya que sumarle. */
  | { readonly hacia: string; readonly mas?: number }
  /** Una referencia de Java: la dirección partida por ocho, que cabe en cuatro bytes. */
  | { readonly comprimida: string };

export type NuevaPalabra = Pick<Palabra, 'nombre' | 'papel'> & {
  readonly corto: string;
  readonly desplazamiento: number;
  readonly octetos: number;
  readonly valor: Contenido;
};

/** Una palabra del plano de un tipo de figura: `medida` dice que guarda el campo de ese número. */
export type PalabraDePlano = Omit<NuevaPalabra, 'valor'> & {
  readonly valor: Contenido | { readonly medida: number } | 'numero-de-objeto';
  readonly base?: string;
};

export interface Plano {
  readonly tamano: number;
  readonly bases: readonly {
    readonly corto: string;
    readonly nombre: string;
    readonly desplazamiento: number;
    readonly tamano: number;
  }[];
  readonly palabras: readonly PalabraDePlano[];
  /** A qué byte del objeto apunta la lista. */
  readonly vista: number;
}

export class Obra {
  readonly franja: string;
  readonly #bloques: Bloque[] = [];
  readonly #palabras: Palabra[] = [];
  readonly #funciones: Funcion[] = [];
  readonly #direcciones = new Map<string, number>();
  #codigo: number;

  constructor(franja: string, codigo: number) {
    this.franja = franja;
    this.#codigo = codigo;
  }

  id(corto: string): IdPieza {
    return `${this.franja}/${corto}`;
  }

  direccionDe(corto: string): number {
    const direccion = this.#direcciones.get(corto);
    if (direccion === undefined) throw new RangeError(`Todavía no está colocado ${corto}.`);
    return direccion;
  }

  bloque(corto: string, bloque: Omit<Bloque, 'id' | 'padre'> & { readonly dentroDe?: string }): void {
    const { dentroDe, ...resto } = bloque;
    this.#direcciones.set(corto, bloque.direccion);
    this.#bloques.push({
      ...resto,
      id: this.id(corto),
      padre: dentroDe === undefined ? this.franja : this.id(dentroDe),
    });
  }

  /** Escribe una palabra en un bloque ya colocado; el desplazamiento se cuenta desde su principio. */
  palabra(bloque: string, { corto, desplazamiento, octetos, valor, nombre, papel }: NuevaPalabra): void {
    const direccion = this.direccionDe(bloque) + desplazamiento;
    let bytes: readonly number[];
    let formato: Formato;
    let apunta: IdPieza | null = null;
    if ('hacia' in valor) {
      bytes = octetosDeEntero(this.direccionDe(valor.hacia) + (valor.mas ?? 0), octetos);
      formato = 'direccion';
      apunta = this.id(valor.hacia);
    } else if ('comprimida' in valor) {
      bytes = octetosDeEntero(this.direccionDe(valor.comprimida) / 8, octetos);
      formato = 'direccion';
      apunta = this.id(valor.comprimida);
    } else if ('real' in valor) {
      bytes = octetosDeReal(valor.real);
      formato = 'real';
    } else {
      bytes = octetosDeEntero(valor.entero, octetos);
      formato = 'entero';
    }
    const id = this.id(`${bloque}/${corto}`);
    this.#palabras.push({
      id,
      bloque: this.id(bloque),
      nombre,
      papel,
      direccion,
      octetos: bytes,
      formato,
      apunta,
    });
  }

  /** Palabras seguidas de ocho bytes, como las de cualquier tabla. */
  tabla(bloque: string, palabras: readonly Omit<NuevaPalabra, 'desplazamiento' | 'octetos'>[]): void {
    palabras.forEach((palabra, posicion) => {
      this.palabra(bloque, { ...palabra, desplazamiento: 8 * posicion, octetos: 8 });
    });
  }

  funcion(corto: string, funcion: Omit<Funcion, 'id' | 'direccion'>): void {
    const direccion = this.#codigo;
    this.#codigo += ENTRE_FUNCIONES;
    this.#direcciones.set(corto, direccion);
    this.#funciones.push({ ...funcion, id: this.id(corto), direccion });
  }

  /** Coloca un objeto según su plano, con las medidas de una figura. */
  objeto(
    corto: string,
    numero: number,
    { tipo, medidas }: Figura,
    {
      plano,
      direccion,
      dentroDe,
    }: { readonly plano: Plano; readonly direccion: number; readonly dentroDe?: string },
  ): void {
    const { conArticulo } = FIGURAS[tipo];
    this.bloque(corto, {
      nombre: `Objeto ${numero}, ${conArticulo}`,
      papel: 'objeto',
      direccion,
      tamano: plano.tamano,
      figura: tipo,
      ...(dentroDe === undefined ? {} : { dentroDe }),
    });
    for (const base of plano.bases) {
      this.bloque(`${corto}/${base.corto}`, {
        nombre: `${base.nombre} del objeto ${numero}`,
        papel: 'base',
        direccion: direccion + base.desplazamiento,
        tamano: base.tamano,
        figura: tipo,
        dentroDe: corto,
      });
    }
    for (const { base, valor, ...palabra } of plano.palabras) {
      const donde = plano.bases.find((una) => una.corto === base);
      this.palabra(donde === undefined ? corto : `${corto}/${donde.corto}`, {
        ...palabra,
        desplazamiento: palabra.desplazamiento - (donde?.desplazamiento ?? 0),
        valor:
          valor === 'numero-de-objeto'
            ? { entero: numero }
            : 'medida' in valor
              ? { real: medidas[valor.medida] ?? 0 }
              : valor,
      });
    }
  }

  terminar(visitas: readonly Visita[], bytesPorElemento: number | null): Mundo {
    return {
      bloques: this.#bloques,
      palabras: this.#palabras,
      funciones: this.#funciones,
      visitas,
      bytesPorElemento,
    };
  }
}

export const numerar = (figuras: readonly Figura[]): readonly (Figura & { readonly numero: number })[] =>
  figuras.map((figura, posicion) => ({ ...figura, numero: posicion + 1 }));

/** Los campos de una figura como palabras de un plano, a partir de donde los puso el compilador. */
export const camposDePlano = (
  tipo: TipoDeFigura,
  desplazamientoDe: (campo: string) => number,
): readonly PalabraDePlano[] =>
  FIGURAS[tipo].campos.map((campo, medida) => ({
    corto: campo,
    nombre: `Campo \`${campo}\``,
    papel: 'campo',
    desplazamiento: desplazamientoDe(campo),
    octetos: 8,
    valor: { medida },
  }));
