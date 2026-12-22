/**
 * Un programa pequeño de C, con huecos en los que el lector coloca los `free`.
 *
 * Se ejecuta línea a línea y se detiene en cuanto usa o libera un trozo que ya no existe, porque desde ahí C
 * no define lo que pasa. Si llega al final, dice qué trozos se han quedado sin liberar.
 */

/** Una línea del programa tal como la escribe la escena. */
export type Linea =
  | Orden
  | { readonly hace: 'hueco'; readonly id: string }
  /** `if (falla) { … }`. Lo de dentro solo se ejecuta por el camino malo. */
  | { readonly hace: 'si-falla'; readonly dentro: readonly Linea[] };

type Orden =
  | { readonly hace: 'crear'; readonly en: string }
  | { readonly hace: 'copiar'; readonly en: string; readonly de: string }
  /** Recibe el trozo prestado: lo lee y lo deja como estaba. */
  | { readonly hace: 'mirar'; readonly cual: string }
  /** Se queda con el trozo: lo lee y lo libera. */
  | { readonly hace: 'guardar'; readonly cual: string }
  | { readonly hace: 'salir' };

/** Una línea del programa ya con los `free` puestos, que es lo que se ejecuta. */
export type Paso =
  | Orden
  | { readonly hace: 'liberar'; readonly cual: string; readonly hueco: string }
  /** Si no ha fallado nada, se salta los `salta` pasos siguientes. */
  | { readonly hace: 'preguntar'; readonly salta: number };

export interface Puesto {
  readonly hueco: string;
  readonly variable: string;
}

export interface Configuracion {
  readonly lineas: readonly Linea[];
  readonly falla: boolean;
  /** Los `free` colocados, en el orden en que se colocaron. */
  readonly puestos: readonly Puesto[];
}

export interface Variable {
  readonly nombre: string;
  /** El trozo cuya dirección guarda. Cada trozo se llama como la variable en la que nació. */
  readonly trozo: string;
}

export interface Trozo {
  readonly nombre: string;
  readonly liberado: boolean;
}

interface Tropiezo {
  readonly variable: string;
  readonly trozo: string;
  /** El paso del programa compilado en el que se ha parado. */
  readonly donde: number;
}

export type Fin =
  | { readonly como: 'limpio' }
  | { readonly como: 'fuga'; readonly trozos: readonly string[] }
  | ({ readonly como: 'doble-liberacion' } & Tropiezo)
  | ({ readonly como: 'uso-tras-liberar' } & Tropiezo);

export interface Estado {
  readonly configuracion: Configuracion;
  /** El paso que toca ejecutar. */
  readonly ahora: number;
  readonly variables: readonly Variable[];
  readonly trozos: readonly Trozo[];
  readonly fin: Fin | null;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  /** Coloca `free(variable)` en un hueco, o lo quita si ya estaba. El programa vuelve a empezar. */
  | ({ readonly tipo: 'poner' } & Puesto)
  | { readonly tipo: 'camino'; readonly falla: boolean };

export type Suceso =
  | { readonly tipo: 'crea'; readonly variable: string }
  | { readonly tipo: 'copia'; readonly variable: string; readonly de: string; readonly trozo: string }
  | { readonly tipo: 'usa' | 'guarda' | 'libera'; readonly variable: string; readonly trozo: string }
  | { readonly tipo: 'comprueba'; readonly falla: boolean }
  | { readonly tipo: 'termina'; readonly fin: Fin }
  | ({ readonly tipo: 'pone' | 'quita' } & Puesto)
  | { readonly tipo: 'cambia-de-camino'; readonly falla: boolean }
  | { readonly tipo: 'no-procede'; readonly razon: 'terminado' | 'mismo-camino' | 'un-solo-camino' }
  | ({ readonly tipo: 'no-procede'; readonly razon: 'hueco-desconocido' | 'aun-no-existe' } & Puesto);

export interface Transicion {
  readonly estado: Estado;
  readonly sucesos: readonly [Suceso, ...Suceso[]];
}

/** El programa que sale al poner cada `free` en su hueco. Los huecos vacíos desaparecen. */
export function compilar({ lineas, puestos }: Pick<Configuracion, 'lineas' | 'puestos'>): readonly Paso[] {
  return lineas.flatMap((linea): readonly Paso[] => {
    switch (linea.hace) {
      case 'hueco':
        return puestos
          .filter(({ hueco }) => hueco === linea.id)
          .map(({ variable, hueco }) => ({ hace: 'liberar', cual: variable, hueco }));
      case 'si-falla': {
        const dentro = compilar({ lineas: linea.dentro, puestos });
        return [{ hace: 'preguntar', salta: dentro.length }, ...dentro];
      }
      case 'crear':
      case 'copiar':
      case 'mirar':
      case 'guardar':
      case 'salir':
        return [linea];
    }
  });
}

/** Lo que hay declarado en cada hueco, que es lo que se puede liberar en él. */
export function huecosDe(
  lineas: readonly Linea[],
  antes: readonly string[] = [],
): ReadonlyMap<string, readonly string[]> {
  const huecos = new Map<string, readonly string[]>();
  let declaradas = antes;
  for (const linea of lineas) {
    if (linea.hace === 'hueco') huecos.set(linea.id, declaradas);
    if (linea.hace === 'crear' || linea.hace === 'copiar') declaradas = [...declaradas, linea.en];
    if (linea.hace === 'si-falla') {
      for (const [id, visibles] of huecosDe(linea.dentro, declaradas)) huecos.set(id, visibles);
    }
  }
  return huecos;
}

/** Una escena mal escrita se descubre al construir el libro, y no cuando el lector llega a la línea. */
function comprobar(pasos: readonly Paso[]): void {
  const declaradas = new Set<string>();
  for (const paso of pasos) {
    const usa = paso.hace === 'copiar' ? paso.de : 'cual' in paso ? paso.cual : null;
    if (usa !== null && !declaradas.has(usa)) throw new Error(`\`${usa}\` se usa antes de declararla`);
    if ('en' in paso) {
      if (declaradas.has(paso.en)) throw new Error(`\`${paso.en}\` se declara dos veces`);
      declaradas.add(paso.en);
    }
  }
}

export function empezar(configuracion: Configuracion): Estado {
  comprobar(compilar(configuracion));
  return { configuracion, ahora: 0, variables: [], trozos: [], fin: null };
}

const acabar = (estado: Estado, fin: Fin): Transicion => ({
  estado: { ...estado, fin },
  sucesos: [{ tipo: 'termina', fin }],
});

function salir(estado: Estado): Transicion {
  const perdidos = estado.trozos.filter(({ liberado }) => !liberado).map(({ nombre }) => nombre);
  return acabar(estado, perdidos.length === 0 ? { como: 'limpio' } : { como: 'fuga', trozos: perdidos });
}

const soltar = (trozos: readonly Trozo[], cual: string): readonly Trozo[] =>
  trozos.map((trozo) => (trozo.nombre === cual ? { ...trozo, liberado: true } : trozo));

/** Los pasos que tocan un trozo que ya existe: leerlo, copiar su dirección, cederlo o liberarlo. */
function conTrozo(
  estado: Estado,
  paso: Extract<Paso, { hace: 'copiar' | 'mirar' | 'guardar' | 'liberar' }>,
): Transicion {
  const variable = paso.hace === 'copiar' ? paso.de : paso.cual;
  const trozo = estado.variables.find(({ nombre }) => nombre === variable)?.trozo ?? variable;
  const { trozos, variables, ahora } = estado;
  if (trozos.some(({ nombre, liberado }) => nombre === trozo && liberado)) {
    const como = paso.hace === 'liberar' ? 'doble-liberacion' : 'uso-tras-liberar';
    return acabar(estado, { como, variable, trozo, donde: ahora });
  }
  const despues = { ...estado, ahora: ahora + 1 };
  switch (paso.hace) {
    case 'copiar':
      return {
        estado: { ...despues, variables: [...variables, { nombre: paso.en, trozo }] },
        sucesos: [{ tipo: 'copia', variable: paso.en, de: variable, trozo }],
      };
    case 'mirar':
      return { estado: despues, sucesos: [{ tipo: 'usa', variable, trozo }] };
    case 'guardar':
      return {
        estado: { ...despues, trozos: soltar(trozos, trozo) },
        sucesos: [{ tipo: 'guarda', variable, trozo }],
      };
    case 'liberar':
      return {
        estado: { ...despues, trozos: soltar(trozos, trozo) },
        sucesos: [{ tipo: 'libera', variable, trozo }],
      };
  }
}

function seguir(estado: Estado): Transicion {
  const { configuracion, ahora, variables, trozos } = estado;
  const paso = compilar(configuracion)[ahora];
  if (paso === undefined) return salir(estado);
  switch (paso.hace) {
    case 'salir':
      return salir(estado);
    case 'crear':
      return {
        estado: {
          ...estado,
          ahora: ahora + 1,
          variables: [...variables, { nombre: paso.en, trozo: paso.en }],
          trozos: [...trozos, { nombre: paso.en, liberado: false }],
        },
        sucesos: [{ tipo: 'crea', variable: paso.en }],
      };
    case 'preguntar': {
      const { falla } = configuracion;
      return {
        estado: { ...estado, ahora: ahora + 1 + (falla ? 0 : paso.salta) },
        sucesos: [{ tipo: 'comprueba', falla }],
      };
    }
    case 'copiar':
    case 'mirar':
    case 'guardar':
    case 'liberar':
      return conTrozo(estado, paso);
  }
}

function poner(estado: Estado, { hueco, variable }: Puesto): Transicion {
  const { configuracion } = estado;
  const visibles = huecosDe(configuracion.lineas).get(hueco);
  const cabe = visibles?.includes(variable) ?? false;
  if (!cabe) {
    const razon = visibles === undefined ? 'hueco-desconocido' : 'aun-no-existe';
    return { estado, sucesos: [{ tipo: 'no-procede', razon, hueco, variable }] };
  }
  const otros = configuracion.puestos.filter(
    (puesto) => puesto.hueco !== hueco || puesto.variable !== variable,
  );
  const estaba = otros.length < configuracion.puestos.length;
  return {
    estado: empezar({ ...configuracion, puestos: estaba ? otros : [...otros, { hueco, variable }] }),
    sucesos: [{ tipo: estaba ? 'quita' : 'pone', hueco, variable }],
  };
}

function cambiarDeCamino(estado: Estado, falla: boolean): Transicion {
  const { configuracion } = estado;
  const razon = !configuracion.lineas.some(({ hace }) => hace === 'si-falla')
    ? 'un-solo-camino'
    : falla === configuracion.falla
      ? 'mismo-camino'
      : null;
  return razon === null
    ? { estado: empezar({ ...configuracion, falla }), sucesos: [{ tipo: 'cambia-de-camino', falla }] }
    : { estado, sucesos: [{ tipo: 'no-procede', razon }] };
}

export function aplicar(estado: Estado, accion: Accion): Transicion {
  switch (accion.tipo) {
    case 'seguir':
      return estado.fin === null
        ? seguir(estado)
        : { estado, sucesos: [{ tipo: 'no-procede', razon: 'terminado' }] };
    case 'poner':
      return poner(estado, accion);
    case 'camino':
      return cambiarDeCamino(estado, accion.falla);
  }
}
