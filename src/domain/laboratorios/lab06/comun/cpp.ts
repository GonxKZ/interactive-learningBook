/**
 * Cómo coloca un compilador de C++ un objeto y sus tablas de funciones virtuales en x86-64 con Linux.
 *
 * Las reglas son las de la ABI de C++ de Itanium, que siguen GCC y Clang: elección de la base
 * primaria, reparto de bases y campos (apartado 2.4), aprovechamiento del relleno del final de las
 * bases que no son POD, y orden de las entradas de cada tabla y de las tablas de un grupo (apartado
 * 2.5). El modelo se queda en lo que se puede comprobar con los dos compiladores: herencia sin
 * `virtual`, sin bases repetidas ni vacías, sin campos de bits y con campos escalares.
 */
import { alinear, type Campo, type CampoColocado, ESCALARES } from './c.ts';

export interface ClaseCpp {
  readonly nombre: string;
  /** Bases directas, públicas y sin `virtual`, en el orden en que se declaran. */
  readonly bases: readonly string[];
  readonly campos: readonly Campo[];
  /** Funciones virtuales que declara la clase, nuevas o redefinidas, en el orden en que aparecen. */
  readonly virtuales: readonly string[];
  /** Las que declara puras, sin cuerpo. */
  readonly puras?: readonly string[];
  /** Si declara `virtual ~X()`, y si lo hace antes o después de las demás funciones virtuales. */
  readonly destructorVirtual?: 'antes' | 'despues';
  /** Un constructor escrito a mano basta para que deje de ser un POD. */
  readonly constructorPropio?: boolean;
}

export interface Subobjeto {
  readonly clase: string;
  readonly desplazamiento: number;
}

export interface CampoDeClase extends CampoColocado {
  readonly clase: string;
}

export interface DisposicionDeClase {
  readonly clase: string;
  /** Lo que devuelve `sizeof`. */
  readonly tamano: number;
  readonly alineacion: number;
  /** Hasta dónde llegan los datos; lo que queda detrás es relleno que una clase hija puede usar. */
  readonly tamanoDeDatos: number;
  readonly basePrimaria: string | null;
  /** Todas las bases, directas o no, en el orden en que se reparten. */
  readonly bases: readonly Subobjeto[];
  /** Dónde hay un puntero a tabla y de quién es la tabla a la que apunta. */
  readonly punteros: readonly Subobjeto[];
  /** Todos los campos del objeto, también los de sus bases, por desplazamiento. */
  readonly campos: readonly CampoDeClase[];
}

export type EntradaDeTabla =
  | { readonly tipo: 'desplazamiento'; readonly valor: number }
  | { readonly tipo: 'tipo'; readonly clase: string }
  | { readonly tipo: 'funcion'; readonly funcion: string; readonly clase: string; readonly ajuste: number }
  | {
      readonly tipo: 'destructor';
      readonly cual: 'completo' | 'con-borrado';
      readonly clase: string;
      readonly ajuste: number;
    }
  | { readonly tipo: 'pura'; readonly funcion: string };

export interface TablaVirtual extends Subobjeto {
  readonly entradas: readonly EntradaDeTabla[];
}

type Hueco =
  | { readonly tipo: 'funcion'; readonly funcion: string }
  | { readonly tipo: 'destructor'; readonly cual: 'completo' | 'con-borrado' };

const DESTRUCTORES: readonly Hueco[] = [
  { tipo: 'destructor', cual: 'completo' },
  { tipo: 'destructor', cual: 'con-borrado' },
];
const PUNTERO = 8;

class Jerarquia {
  readonly #clases: ReadonlyMap<string, ClaseCpp>;

  constructor(clases: readonly ClaseCpp[]) {
    this.#clases = new Map(clases.map((clase) => [clase.nombre, clase]));
  }

  clase(nombre: string): ClaseCpp {
    const clase = this.#clases.get(nombre);
    if (clase === undefined) throw new RangeError(`No hay ninguna clase ${nombre}.`);
    return clase;
  }

  esDinamica(nombre: string): boolean {
    const clase = this.clase(nombre);
    return (
      clase.virtuales.length > 0 ||
      clase.destructorVirtual !== undefined ||
      clase.bases.some((base) => this.esDinamica(base))
    );
  }

  destructorVirtual(nombre: string): boolean {
    const clase = this.clase(nombre);
    return clase.destructorVirtual !== undefined || clase.bases.some((base) => this.destructorVirtual(base));
  }

  /** POD en el sentido de C++03, que es el que usa la ABI para decidir si se toca el relleno. */
  esPod(nombre: string): boolean {
    const clase = this.clase(nombre);
    return clase.bases.length === 0 && !this.esDinamica(nombre) && clase.constructorPropio !== true;
  }

  primaria(nombre: string): string | null {
    return this.clase(nombre).bases.find((base) => this.esDinamica(base)) ?? null;
  }

  /** La clase y las bases primarias que comparten con ella el puntero a tabla. */
  cadenaPrimaria(nombre: string): readonly string[] {
    const primaria = this.primaria(nombre);
    return primaria === null ? [nombre] : [nombre, ...this.cadenaPrimaria(primaria)];
  }

  todasLasBases(nombre: string): readonly string[] {
    return this.clase(nombre).bases.flatMap((base) => [base, ...this.todasLasBases(base)]);
  }

  /** Las entradas de funciones de la tabla principal, en orden: primero las de la base primaria. */
  huecos(nombre: string): readonly Hueco[] {
    const clase = this.clase(nombre);
    const primaria = this.primaria(nombre);
    const heredados = primaria === null ? [] : this.huecos(primaria);
    const nuevas = clase.virtuales
      .filter((funcion) => !heredados.some((hueco) => hueco.tipo === 'funcion' && hueco.funcion === funcion))
      .map((funcion): Hueco => ({ tipo: 'funcion', funcion }));
    const yaTieneDestructor = heredados.some((hueco) => hueco.tipo === 'destructor');
    if (yaTieneDestructor || !this.destructorVirtual(nombre)) return [...heredados, ...nuevas];
    return clase.destructorVirtual === 'antes'
      ? [...heredados, ...DESTRUCTORES, ...nuevas]
      : [...heredados, ...nuevas, ...DESTRUCTORES];
  }
}

function comprobarBases(jerarquia: Jerarquia, nombre: string): void {
  const bases = jerarquia.todasLasBases(nombre);
  const repetida = bases.find((base, posicion) => bases.indexOf(base) !== posicion);
  if (repetida !== undefined) {
    throw new RangeError(`${repetida} aparece dos veces entre las bases de ${nombre}.`);
  }
}

interface Reparto {
  readonly disposicion: DisposicionDeClase;
  /** El tamaño sin el relleno del final: lo que ocupa cuando es base de otra clase. */
  readonly comoBase: number;
}

function repartir(jerarquia: Jerarquia, nombre: string): Reparto {
  const clase = jerarquia.clase(nombre);
  const primaria = jerarquia.primaria(nombre);
  let tamano = 0;
  let datos = 0;
  let alineacion = 1;
  const bases: Subobjeto[] = [];
  const campos: CampoDeClase[] = [];
  if (primaria === null && jerarquia.esDinamica(nombre)) {
    tamano = PUNTERO;
    datos = PUNTERO;
    alineacion = PUNTERO;
  }
  const orden =
    primaria === null ? clase.bases : [primaria, ...clase.bases.filter((base) => base !== primaria)];
  for (const base of orden) {
    const { disposicion, comoBase } = repartir(jerarquia, base);
    if (comoBase === 0) throw new RangeError(`${base} es una base vacía, y este modelo no las coloca.`);
    const desplazamiento = alinear(datos, disposicion.alineacion);
    bases.push(
      { clase: base, desplazamiento },
      ...disposicion.bases.map((otra) => ({ ...otra, desplazamiento: otra.desplazamiento + desplazamiento })),
    );
    campos.push(
      ...disposicion.campos.map((campo) => ({
        ...campo,
        desplazamiento: campo.desplazamiento + desplazamiento,
      })),
    );
    datos = desplazamiento + comoBase;
    tamano = Math.max(tamano, datos);
    alineacion = Math.max(alineacion, disposicion.alineacion);
  }
  for (const campo of clase.campos) {
    const medidas = ESCALARES[campo.tipo];
    const desplazamiento = alinear(datos, medidas.alineacion);
    campos.push({ clase: nombre, ...campo, desplazamiento, tamano: medidas.tamano });
    datos = desplazamiento + medidas.tamano;
    tamano = Math.max(tamano, datos);
    alineacion = Math.max(alineacion, medidas.alineacion);
  }
  const redondeado = alinear(Math.max(tamano, 1), alineacion);
  const pod = jerarquia.esPod(nombre);
  const desplazamientos = new Map([
    [nombre, 0],
    ...bases.map(({ clase: otra, desplazamiento }) => [otra, desplazamiento] as const),
  ]);
  return {
    disposicion: {
      clase: nombre,
      tamano: redondeado,
      alineacion,
      tamanoDeDatos: pod ? redondeado : datos,
      basePrimaria: primaria,
      bases,
      punteros: duenosDeTabla(jerarquia, nombre).map((dueno) => ({
        clase: dueno,
        desplazamiento: desplazamientos.get(dueno) ?? 0,
      })),
      campos: campos.toSorted((uno, otro) => uno.desplazamiento - otro.desplazamiento),
    },
    comoBase: pod ? redondeado : tamano,
  };
}

/** Las clases con tabla propia, en el orden del grafo de herencia y sin las bases primarias. */
function duenosDeTabla(jerarquia: Jerarquia, nombre: string): readonly string[] {
  const visitar = (clase: string, esPrimaria: boolean): readonly string[] => {
    if (!jerarquia.esDinamica(clase)) return [];
    const primaria = jerarquia.primaria(clase);
    return [
      ...(esPrimaria ? [] : [clase]),
      ...jerarquia.clase(clase).bases.flatMap((base) => visitar(base, base === primaria)),
    ];
  };
  return visitar(nombre, false);
}

export function disponerClase(clases: readonly ClaseCpp[], nombre: string): DisposicionDeClase {
  const jerarquia = new Jerarquia(clases);
  comprobarBases(jerarquia, nombre);
  return repartir(jerarquia, nombre).disposicion;
}

/** El camino de herencia desde la clase completa hasta una de sus bases, las dos incluidas. */
function camino(jerarquia: Jerarquia, desde: string, hasta: string): readonly string[] {
  if (desde === hasta) return [desde];
  for (const base of jerarquia.clase(desde).bases) {
    const resto = camino(jerarquia, base, hasta);
    if (resto.length > 0) return [desde, ...resto];
  }
  return [];
}

export function grupoDeTablas(clases: readonly ClaseCpp[], nombre: string): readonly TablaVirtual[] {
  const jerarquia = new Jerarquia(clases);
  comprobarBases(jerarquia, nombre);
  const { disposicion } = repartir(jerarquia, nombre);
  const desplazamientoDe = (clase: string): number =>
    disposicion.bases.find((base) => base.clase === clase)?.desplazamiento ?? 0;
  return disposicion.punteros.map(({ clase: dueno, desplazamiento }): TablaVirtual => {
    const candidatas = [...camino(jerarquia, nombre, dueno).slice(0, -1), ...jerarquia.cadenaPrimaria(dueno)];
    const entradas = jerarquia.huecos(dueno).map((hueco): EntradaDeTabla => {
      if (hueco.tipo === 'destructor') {
        return { ...hueco, clase: nombre, ajuste: 0 - desplazamiento };
      }
      const quien =
        candidatas.find((clase) => jerarquia.clase(clase).virtuales.includes(hueco.funcion)) ?? dueno;
      if (jerarquia.clase(quien).puras?.includes(hueco.funcion) === true) {
        return { tipo: 'pura', funcion: hueco.funcion };
      }
      return { ...hueco, clase: quien, ajuste: desplazamientoDe(quien) - desplazamiento };
    });
    return {
      clase: dueno,
      desplazamiento,
      entradas: [
        { tipo: 'desplazamiento', valor: 0 - desplazamiento },
        { tipo: 'tipo', clase: nombre },
        ...entradas,
      ],
    };
  });
}
