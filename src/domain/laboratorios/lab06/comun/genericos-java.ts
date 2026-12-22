/**
 * Lo que hace `javac` con los genéricos: borra los tipos, escribe los descriptores y añade los métodos
 * puente que hagan falta para que sobrescribir siga funcionando.
 *
 * Sigue las reglas de la JLS (§4.6 para borrar, §8.4.8 para sobrescribir) y, para los puentes, las
 * condiciones de `javac` 21. No comprueba que el programa esté bien escrito.
 */
export type TipoGenerico =
  | { readonly variable: string }
  | { readonly clase: string; readonly argumentos: readonly TipoGenerico[] }
  | { readonly primitivo: 'int' | 'void' };

export interface Variable {
  readonly nombre: string;
  /** Nula si no se escribe ninguna: entonces es `Object`. */
  readonly cota: TipoGenerico | null;
}

export interface MetodoGenerico {
  readonly nombre: string;
  readonly parametros: readonly TipoGenerico[];
  readonly devuelve: TipoGenerico;
  readonly abstracto: boolean;
}

export interface ClaseGenerica {
  readonly nombre: string;
  readonly esInterfaz: boolean;
  readonly variables: readonly Variable[];
  /** La clase de la que hereda; nula si solo hereda de `Object`. */
  readonly padre: TipoGenerico | null;
  readonly interfaces: readonly TipoGenerico[];
  readonly metodos: readonly MetodoGenerico[];
}

export const clase = (nombre: string, ...argumentos: readonly TipoGenerico[]): TipoGenerico => ({
  clase: nombre,
  argumentos,
});
export const variable = (nombre: string): TipoGenerico => ({ variable: nombre });
export const INT: TipoGenerico = { primitivo: 'int' };
export const VOID: TipoGenerico = { primitivo: 'void' };
const OBJETO = clase('Object');

type Entorno = ReadonlyMap<string, TipoGenerico>;

/** Cambia cada variable por lo que vale en ese entorno. */
export function sustituir(tipo: TipoGenerico, entorno: Entorno): TipoGenerico {
  if ('variable' in tipo) return entorno.get(tipo.variable) ?? tipo;
  if ('primitivo' in tipo) return tipo;
  return { ...tipo, argumentos: tipo.argumentos.map((uno) => sustituir(uno, entorno)) };
}

/** Quita los argumentos y cambia cada variable por su límite. */
export function borrar(tipo: TipoGenerico, variables: readonly Variable[]): TipoGenerico {
  if ('primitivo' in tipo) return tipo;
  if ('clase' in tipo) return clase(tipo.clase);
  const cota = variables.find(({ nombre }) => nombre === tipo.variable)?.cota ?? null;
  return cota === null ? OBJETO : borrar(cota, variables);
}

export function escribirTipo(tipo: TipoGenerico): string {
  if ('variable' in tipo) return tipo.variable;
  if ('primitivo' in tipo) return tipo.primitivo;
  const { clase: nombre, argumentos } = tipo;
  return argumentos.length === 0 ? nombre : `${nombre}<${argumentos.map(escribirTipo).join(', ')}>`;
}

const DE_JAVA_LANG = new Set(['Object', 'String', 'Integer', 'Comparable']);

function describirTipo(tipo: TipoGenerico): string {
  if ('primitivo' in tipo) return tipo.primitivo === 'int' ? 'I' : 'V';
  if ('variable' in tipo) return `T${tipo.variable};`;
  const { clase: nombre, argumentos } = tipo;
  const dentro = argumentos.length === 0 ? '' : `<${argumentos.map(describirTipo).join('')}>`;
  return `L${DE_JAVA_LANG.has(nombre) ? 'java/lang/' : ''}${nombre}${dentro};`;
}

/** «(Ljava/lang/Object;)I», el nombre con el que la máquina virtual distingue dos métodos. */
export function descriptorDe(
  { parametros, devuelve }: MetodoGenerico,
  variables: readonly Variable[],
): string {
  const escribir = (tipo: TipoGenerico): string => describirTipo(borrar(tipo, variables));
  return `(${parametros.map(escribir).join('')})${escribir(devuelve)}`;
}

/** Lo que guarda el atributo `Signature`; nulo si el método no usa genéricos. */
export function firmaDe({ parametros, devuelve }: MetodoGenerico): string | null {
  const usaGenericos = [...parametros, devuelve].some(
    (tipo) => 'variable' in tipo || ('clase' in tipo && tipo.argumentos.length > 0),
  );
  return usaGenericos ? `(${parametros.map(describirTipo).join('')})${describirTipo(devuelve)}` : null;
}

interface Antepasado {
  readonly clase: ClaseGenerica;
  /** Qué vale cada una de sus variables visto desde la clase de la que se parte. */
  readonly entorno: Entorno;
}

/** Los padres directos que se escriben en la cabecera, con sus variables ya puestas. */
function padresDe(
  clases: readonly ClaseGenerica[],
  tipos: readonly TipoGenerico[],
  entorno: Entorno,
): readonly Antepasado[] {
  return tipos.flatMap((tipo) => {
    const padre = 'clase' in tipo ? clases.find(({ nombre }) => nombre === tipo.clase) : undefined;
    if (padre === undefined || !('clase' in tipo)) return [];
    const valores = padre.variables.map(
      ({ nombre }, cual) => [nombre, sustituir(tipo.argumentos[cual] ?? OBJETO, entorno)] as const,
    );
    return [{ clase: padre, entorno: new Map(valores) }];
  });
}

/** La clase y las clases de las que hereda, de abajo arriba. Las interfaces no entran. */
function cadenaDe(clases: readonly ClaseGenerica[], origen: ClaseGenerica): readonly Antepasado[] {
  const cadena: Antepasado[] = [{ clase: origen, entorno: new Map() }];
  for (const { clase: una, entorno } of cadena) {
    if (una.padre !== null) cadena.push(...padresDe(clases, [una.padre], entorno));
  }
  return cadena;
}

/** Todo de lo que hereda, sin repetir: cada clase de la cadena y las interfaces que hay detrás. */
export function linajeDe(clases: readonly ClaseGenerica[], origen: ClaseGenerica): readonly Antepasado[] {
  const vistos = new Map<string, Antepasado>();
  const visitar = (uno: Antepasado): void => {
    if (vistos.has(uno.clase.nombre)) return;
    vistos.set(uno.clase.nombre, uno);
    padresDe(clases, uno.clase.interfaces, uno.entorno).forEach(visitar);
  };
  cadenaDe(clases, origen).forEach(visitar);
  return [...vistos.values()];
}

/** Si un tipo ya borrado sirve donde se pide otro, también borrado. */
export function encaja(clases: readonly ClaseGenerica[], llega: TipoGenerico, pide: TipoGenerico): boolean {
  const [desde, hasta] = [escribirTipo(llega), escribirTipo(pide)];
  if (desde === hasta || (hasta === 'Object' && 'clase' in llega)) return true;
  if (hasta === 'Comparable' && (desde === 'Integer' || desde === 'String')) return true;
  const una = clases.find(({ nombre }) => nombre === desde);
  return una !== undefined && linajeDe(clases, una).some(({ clase: padre }) => padre.nombre === hasta);
}

export interface Puente {
  readonly nombre: string;
  /** El descriptor que tenía el método en la clase o en la interfaz de la que se hereda. */
  readonly descriptor: string;
  /** Dónde estaba declarado así. */
  readonly por: string;
  /** El método de verdad, al que llama. */
  readonly llama: { readonly clase: string; readonly descriptor: string };
  /** A qué se convierte cada parámetro antes de llamar; nulo si ya encaja. */
  readonly conversiones: readonly (string | null)[];
  /** A qué se convierte lo que devuelve; nulo si ya encaja. */
  readonly alVolver: string | null;
}

export interface MetodoCompilado {
  readonly metodo: MetodoGenerico;
  readonly descriptor: string;
  readonly firma: string | null;
}

export interface ClaseCompilada {
  readonly nombre: string;
  readonly metodos: readonly MetodoCompilado[];
  readonly puentes: readonly Puente[];
}

interface Declarado extends Antepasado {
  readonly metodo: MetodoGenerico;
}

/** Los tipos de un método vistos desde una clase que lo hereda. */
const vistoDesde = ({ metodo, entorno }: Declarado): MetodoGenerico => ({
  ...metodo,
  parametros: metodo.parametros.map((tipo) => sustituir(tipo, entorno)),
  devuelve: sustituir(metodo.devuelve, entorno),
});

/**
 * Si un método tiene los mismos parámetros que otro heredado, o los que le quedan al heredado después de
 * borrarlo: `poner(Integer)` también sobrescribe a un `poner(T)` con `T extends Integer`.
 */
function mismosParametros(uno: Declarado, heredado: Declarado, variables: readonly Variable[]): boolean {
  const [suyos, otros] = [vistoDesde(uno).parametros, vistoDesde(heredado).parametros];
  const escribir = (tipos: readonly TipoGenerico[]): string => tipos.map(escribirTipo).join(', ');
  const escritos = escribir(suyos);
  return escritos === escribir(otros) || escritos === escribir(otros.map((tipo) => borrar(tipo, variables)));
}

/** Compila las clases en orden: los padres tienen que ir antes que sus hijas. */
export function compilar(clases: readonly ClaseGenerica[]): readonly ClaseCompilada[] {
  const hechas = new Map<string, ClaseCompilada>();
  for (const origen of clases) {
    const metodos = origen.metodos.map((metodo) => ({
      metodo,
      descriptor: descriptorDe(metodo, origen.variables),
      firma: firmaDe(metodo),
    }));
    const puentes: Puente[] = [];
    hechas.set(origen.nombre, { nombre: origen.nombre, metodos, puentes });
    for (const antepasado of linajeDe(clases, origen)) {
      for (const metodo of antepasado.clase.metodos) {
        const puente = puenteHacia(clases, hechas, origen, { ...antepasado, metodo });
        if (puente !== null) puentes.push(puente);
      }
    }
  }
  return [...hechas.values()];
}

const heredaDe = (clases: readonly ClaseGenerica[], una: ClaseGenerica, otra: ClaseGenerica): boolean =>
  linajeDe(clases, una).some(({ clase: padre }) => padre.nombre === otra.nombre);

/**
 * El puente que necesita una clase para que quien llame con el descriptor de un método heredado llegue al
 * que lo sobrescribe. Nulo si no hace falta. Son las condiciones de `TransTypes`, la parte de `javac` que
 * borra los tipos, menos una: el puente que recibe una clase pública al heredar un método público de otra que
 * no lo es. Las clases de aquí no llevan `public`.
 */
function puenteHacia(
  clases: readonly ClaseGenerica[],
  hechas: ReadonlyMap<string, ClaseCompilada>,
  origen: ClaseGenerica,
  heredado: Declarado,
): Puente | null {
  const cadena = cadenaDe(clases, origen);
  const { nombre, abstracto } = heredado.metodo;
  /** Un método sirve si su clase hereda de la otra, o si tiene cuerpo y el heredado no. */
  const puedeServir = (una: ClaseGenerica, sinCuerpo: boolean): boolean =>
    heredaDe(clases, una, heredado.clase) || (!sinCuerpo && abstracto);

  const deVerdad = cadena
    .flatMap((uno) => uno.clase.metodos.map((metodo): Declarado => ({ ...uno, metodo })))
    .find(
      (uno) =>
        uno.metodo.nombre === nombre &&
        puedeServir(uno.clase, uno.metodo.abstracto) &&
        mismosParametros(uno, heredado, origen.variables),
    );
  if (deVerdad === undefined || deVerdad.metodo === heredado.metodo) return null;

  const pedido = descriptorDe(heredado.metodo, heredado.clase.variables);
  const descriptor = descriptorDe(deVerdad.metodo, deVerdad.clase.variables);
  if (pedido === descriptor) return null;
  // Quien llame con ese descriptor llega ya a un método, puente o no, que está a la altura del de verdad.
  const alLlamar = cadena.find(({ clase: una }) => {
    const hecha = hechas.get(una.nombre);
    return (
      hecha?.puentes.some((uno) => uno.nombre === nombre && uno.descriptor === pedido) === true ||
      hecha?.metodos.some(
        (uno) =>
          uno.metodo.nombre === nombre && uno.descriptor === pedido && puedeServir(una, uno.metodo.abstracto),
      ) === true
    );
  });
  if (
    alLlamar !== undefined &&
    alLlamar.clase !== heredado.clase &&
    heredaDe(clases, alLlamar.clase, deVerdad.clase)
  ) {
    return null;
  }

  const borrado = ({ clase: una }: Declarado, tipo: TipoGenerico): TipoGenerico =>
    borrar(tipo, una.variables);
  const convertir = (llega: TipoGenerico, pide: TipoGenerico): string | null =>
    encaja(clases, llega, pide) ? null : escribirTipo(pide);
  return {
    nombre,
    descriptor: pedido,
    por: heredado.clase.nombre,
    llama: { clase: deVerdad.clase.nombre, descriptor },
    conversiones: deVerdad.metodo.parametros.map((tipo, cual) =>
      convertir(borrado(heredado, heredado.metodo.parametros[cual] ?? VOID), borrado(deVerdad, tipo)),
    ),
    alVolver: convertir(
      borrado(deVerdad, deVerdad.metodo.devuelve),
      borrado(heredado, heredado.metodo.devuelve),
    ),
  };
}
