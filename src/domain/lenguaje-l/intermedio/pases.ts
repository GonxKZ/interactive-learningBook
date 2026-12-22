/**
 * Los pases del optimizador. Cada uno toma una función en forma SSA y devuelve otra que hace lo mismo: escribe
 * igual, falla igual y en el mismo sitio, y gasta el mismo presupuesto.
 */
import { buscar, en } from '../tablas.ts';
import { constantes } from './analisis-de-flujo.ts';
import { calcularDominancia, domina, postordenInverso } from './dominancia.ts';
import { resolverFlujo } from './flujo.ts';
import {
  claveDeCuenta,
  constante,
  daSiempreLoMismo,
  escribirFinal,
  escribirFuncionIr,
  escribirInstruccion,
  operandosDeFinal,
  predecesoresDe,
  puedeFallar,
  registrosDe,
  seNota,
  sucesoresDe,
  type Bloque,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
  type ProgramaIr,
} from './ir.ts';
import { cambiarFinal, construirSsa, mismoOperando, siguienteId } from './ssa.ts';

/** Cambia en toda la función unos registros por otros operandos. */
function sustituir(funcion: FuncionIr, cambios: ReadonlyMap<number, Operando>): FuncionIr {
  if (cambios.size === 0) return funcion;
  const cambiar = (operando: Operando): Operando => {
    let actual = operando;
    while (actual.clase === 'registro') {
      const otro = cambios.get(actual.registro);
      if (otro === undefined) break;
      actual = otro;
    }
    return actual;
  };
  return {
    ...funcion,
    bloques: funcion.bloques.map((bloque) => ({
      ...bloque,
      instrucciones: bloque.instrucciones.map((instruccion) => ({
        ...instruccion,
        operandos: instruccion.operandos.map(cambiar),
      })),
      final: cambiarFinal(bloque.final, cambiar),
    })),
  };
}

const conInstrucciones = (
  funcion: FuncionIr,
  cambiar: (instrucciones: readonly Instruccion[], bloque: Bloque) => readonly Instruccion[],
): FuncionIr => ({
  ...funcion,
  bloques: funcion.bloques.map((bloque) => ({
    ...bloque,
    instrucciones: cambiar(bloque.instrucciones, bloque),
  })),
});

// Constantes

/**
 * Sustituye por su valor lo que siempre vale lo mismo, y decide los `si` cuya condición ya se sabe. Solo mira
 * los caminos por los que de verdad se puede pasar, como el método de Wegman y Zadeck.
 */
export function propagarConstantes(funcion: FuncionIr): FuncionIr {
  const { antes, despues } = resolverFlujo(funcion, constantes(funcion));
  const cambios = new Map<number, Operando>();
  const sobran = new Set<number>();
  for (const { id: bloque, instrucciones } of funcion.bloques) {
    for (const { id, operacion, destino } of instrucciones) {
      const hecho = operacion === 'phi' ? antes.get(bloque) : despues.get(bloque);
      const dato = destino === null ? undefined : hecho?.get(destino);
      if (destino === null || dato === undefined || dato === null) continue;
      cambios.set(destino, constante(dato.valor));
      // Si se sabe lo que da, no falla. Ya no hace falta hacerla.
      sobran.add(id);
    }
  }
  const sinCuentas = conInstrucciones(funcion, (instrucciones) =>
    instrucciones.filter(({ id }) => !sobran.has(id)),
  );
  return simplificarCaminos(quitarMuertas(sustituir(sinCuentas, cambios)));
}

/** Un `si` con la condición constante es un salto. */
function quitarCaminos(funcion: FuncionIr): FuncionIr {
  return {
    ...funcion,
    bloques: funcion.bloques.map((bloque) => {
      const { final } = bloque;
      if (final.clase !== 'si' || final.condicion.clase !== 'constante') return bloque;
      const a = final.condicion.valor === true ? final.cierto : final.falso;
      return { ...bloque, final: { clase: 'salta', a, nodo: final.nodo } };
    }),
  };
}

// Copias

/** Lee el original en vez de la copia, y quita las `phi` en las que todos los caminos traen lo mismo. */
export function propagarCopias(funcion: FuncionIr): FuncionIr {
  const cambios = new Map<number, Operando>();
  for (const { instrucciones } of funcion.bloques) {
    for (const { operacion, destino, operandos } of instrucciones) {
      if (destino === null) continue;
      const [primero] = operandos;
      if (primero === undefined) continue;
      if (operacion === 'copia') cambios.set(destino, primero);
      if (operacion !== 'phi') continue;
      const otros = operandos.filter(
        (operando) => operando.clase !== 'registro' || operando.registro !== destino,
      );
      const [unico] = otros;
      if (unico !== undefined && otros.every((otro) => mismoOperando(otro, unico)))
        cambios.set(destino, unico);
    }
  }
  return quitarMuertas(sustituir(funcion, cambios));
}

// Cuentas repetidas

/** Una cuenta que ya se ha hecho en un bloque por el que se pasa siempre no se vuelve a hacer. */
export function reutilizarCuentas(funcion: FuncionIr): FuncionIr {
  const dominancia = calcularDominancia(funcion.bloques);
  const porId = new Map(funcion.bloques.map((bloque) => [bloque.id, bloque]));
  const cambios = new Map<number, Operando>();
  const sobran = new Set<number>();
  const hechas = new Map<string, { readonly bloque: number; readonly destino: number }[]>();
  const cambiar = (operando: Operando): Operando =>
    operando.clase === 'registro' ? (cambios.get(operando.registro) ?? operando) : operando;
  for (const id of dominancia.orden) {
    for (const instruccion of buscar(porId, id).instrucciones) {
      const { operacion, destino } = instruccion;
      if (destino === null || !daSiempreLoMismo(operacion)) continue;
      const huella = claveDeCuenta({ ...instruccion, operandos: instruccion.operandos.map(cambiar) });
      const iguales = hechas.get(huella) ?? [];
      const otra = iguales.find(({ bloque }) => domina(dominancia, bloque, id));
      if (otra === undefined) hechas.set(huella, [...iguales, { bloque: id, destino }]);
      else {
        cambios.set(destino, { clase: 'registro', registro: otra.destino });
        sobran.add(instruccion.id);
      }
    }
  }
  return sustituir(
    conInstrucciones(funcion, (instrucciones) => instrucciones.filter(({ id }) => !sobran.has(id))),
    cambios,
  );
}

// Código muerto

/** Quita lo que no usa nadie, salvo si se nota o puede parar el programa. */
export function quitarMuertas(funcion: FuncionIr): FuncionIr {
  const definen = new Map<number, Instruccion>();
  const vivas = new Set<number>();
  const pendientes: number[] = [];
  const usar = (operandos: readonly Operando[]): void => {
    pendientes.push(...registrosDe(operandos));
  };
  for (const { instrucciones, final } of funcion.bloques) {
    usar(operandosDeFinal(final));
    for (const instruccion of instrucciones) {
      if (instruccion.destino !== null) definen.set(instruccion.destino, instruccion);
      if (!seNota(instruccion.operacion) && !puedeFallar(instruccion)) continue;
      vivas.add(instruccion.id);
      usar(instruccion.operandos);
    }
  }
  for (let registro = pendientes.pop(); registro !== undefined; registro = pendientes.pop()) {
    const instruccion = definen.get(registro);
    if (instruccion === undefined || vivas.has(instruccion.id)) continue;
    vivas.add(instruccion.id);
    usar(instruccion.operandos);
  }
  return conInstrucciones(funcion, (instrucciones) => instrucciones.filter(({ id }) => vivas.has(id)));
}

// Caminos

/** Decide los `si` que ya se saben, quita los bloques a los que no se llega y junta los que van siempre seguidos. */
export function simplificarCaminos(funcion: FuncionIr): FuncionIr {
  const decidida = quitarCaminos(funcion);
  const alcanzables = new Set(postordenInverso(decidida.bloques));
  const quedan = decidida.bloques.filter(({ id }) => alcanzables.has(id));
  const llegan = predecesoresDe(quedan);
  // Una phi pierde los operandos de los caminos que ya no existen.
  const sinCaminos = quedan.map((bloque) => ({
    ...bloque,
    instrucciones: bloque.instrucciones.map((instruccion) => {
      if (instruccion.operacion !== 'phi') return instruccion;
      const siguen = instruccion.vienen.map((desde) => buscar(llegan, bloque.id).includes(desde));
      return {
        ...instruccion,
        operandos: instruccion.operandos.filter((_, lugar) => siguen[lugar]),
        vienen: instruccion.vienen.filter((_, lugar) => siguen[lugar]),
      };
    }),
  }));
  return juntarSeguidos({ ...decidida, bloques: sinCaminos });
}

function juntarSeguidos(funcion: FuncionIr): FuncionIr {
  const llegan = predecesoresDe(funcion.bloques);
  const porId = new Map(funcion.bloques.map((bloque) => [bloque.id, bloque]));
  const absorbidos = new Map<number, number>();
  const cambios = new Map<number, Operando>();
  const bloques = funcion.bloques.flatMap((primero): readonly Bloque[] => {
    if (absorbidos.has(primero.id)) return [];
    let junto = primero;
    while (junto.final.clase === 'salta') {
      const siguiente = buscar(porId, junto.final.a);
      const esDeEl = buscar(llegan, siguiente.id).length === 1 && siguiente.id !== primero.id;
      if (!esDeEl || absorbidos.has(siguiente.id) || siguiente.id === en(funcion.bloques, 0).id) break;
      absorbidos.set(siguiente.id, primero.id);
      const suyas = siguiente.instrucciones.filter(({ operacion, destino, operandos }) => {
        if (operacion !== 'phi') return true;
        const [unico] = operandos;
        if (destino !== null && unico !== undefined) cambios.set(destino, unico);
        return false;
      });
      junto = { ...junto, instrucciones: [...junto.instrucciones, ...suyas], final: siguiente.final };
    }
    return [junto];
  });
  // Un bloque ya emitido puede haber absorbido a otro que estaba escrito antes que él.
  const quedan = bloques.filter(({ id }) => !absorbidos.has(id));
  const renombrado = quedan.map((bloque) => ({
    ...bloque,
    instrucciones: bloque.instrucciones.map((instruccion) => ({
      ...instruccion,
      vienen: instruccion.vienen.map((desde) => absorbidos.get(desde) ?? desde),
    })),
  }));
  return sustituir({ ...funcion, bloques: renombrado }, cambios);
}

// Bucles

/**
 * Saca de los bucles las cuentas que dan lo mismo en todas las vueltas. Las que pueden fallar se quedan: el
 * bucle podría no dar ninguna, y entonces el programa fallaría sin motivo.
 */
export function sacarDeLosBucles(funcion: FuncionIr): FuncionIr {
  return buclesDe(funcion).reduce(sacarDe, funcion);
}

export interface Bucle {
  readonly cabecera: number;
  /** Con la cabecera. */
  readonly bloques: ReadonlySet<number>;
}

/** Los bucles naturales, de dentro afuera: un salto que vuelve a un bloque que domina al que salta. */
export function buclesDe({ bloques }: FuncionIr): readonly Bucle[] {
  const dominancia = calcularDominancia(bloques);
  const porCabecera = new Map<number, Set<number>>();
  for (const { id, final } of bloques) {
    for (const cabecera of sucesoresDe(final)) {
      if (!dominancia.llegan.has(id) || !domina(dominancia, cabecera, id)) continue;
      const dentro = porCabecera.get(cabecera) ?? new Set([cabecera]);
      porCabecera.set(cabecera, dentro);
      const pendientes = [id];
      for (let bloque = pendientes.pop(); bloque !== undefined; bloque = pendientes.pop()) {
        if (dentro.has(bloque)) continue;
        dentro.add(bloque);
        pendientes.push(...buscar(dominancia.llegan, bloque));
      }
    }
  }
  return Array.from(porCabecera, ([cabecera, suyos]) => ({ cabecera, bloques: suyos })).sort(
    (a, b) => a.bloques.size - b.bloques.size,
  );
}

function sacarDe(funcion: FuncionIr, { cabecera, bloques: dentro }: Bucle): FuncionIr {
  const entradas = funcion.bloques.filter(
    ({ id, final }) => !dentro.has(id) && sucesoresDe(final).includes(cabecera),
  );
  const [antes] = entradas;
  // Hace falta un sitio al que solo se llegue para entrar en el bucle. Los de L lo tienen siempre.
  if (antes === undefined || entradas.length > 1 || antes.final.clase !== 'salta') return funcion;
  const delBucle = new Set(
    funcion.bloques
      .filter(({ id }) => dentro.has(id))
      .flatMap(({ instrucciones }) =>
        instrucciones.flatMap(({ destino }) => (destino === null ? [] : [destino])),
      ),
  );
  const fuera: Instruccion[] = [];
  let sigue = true;
  while (sigue) {
    sigue = false;
    for (const { id, instrucciones } of funcion.bloques) {
      if (!dentro.has(id)) continue;
      for (const instruccion of instrucciones) {
        const { operacion, destino, operandos } = instruccion;
        const seQueda = destino === null || !delBucle.has(destino) || !daSiempreLoMismo(operacion);
        if (seQueda || puedeFallar(instruccion)) continue;
        if (registrosDe(operandos).some((registro) => delBucle.has(registro))) continue;
        fuera.push(instruccion);
        delBucle.delete(destino);
        sigue = true;
      }
    }
  }
  const sacadas = new Set(fuera.map(({ id }) => id));
  return conInstrucciones(funcion, (instrucciones, { id }) => {
    const quedan = instrucciones.filter((instruccion) => !sacadas.has(instruccion.id));
    return id === antes.id ? [...quedan, ...fuera] : quedan;
  });
}

// Llamadas

/** Hasta cuántas instrucciones puede tener una función para copiarla donde se la llama. */
export const LARGO_DE_COPIA = 12;

/**
 * Copia el cuerpo de las funciones cortas en el sitio de la llamada. Se queda lo que costaba llamarla, para que
 * el presupuesto y la pila se gasten igual.
 */
export function copiarFunciones(funcion: FuncionIr, { funciones }: Pick<ProgramaIr, 'funciones'>): FuncionIr {
  let actual = funcion;
  const largo = ({ bloques }: FuncionIr): number =>
    bloques.reduce((suma, { instrucciones }) => suma + instrucciones.length + 1, 0);
  const seCopia = ({ operacion, datos }: Instruccion): FuncionIr | null => {
    if (operacion !== 'llama') return null;
    const otra = funciones.get(datos[0] ?? -1);
    return otra !== undefined && largo(otra) <= LARGO_DE_COPIA ? otra : null;
  };
  // Las llamadas que trae el cuerpo copiado no se vuelven a mirar: basta con un nivel.
  const pendientes = new Set(
    funcion.bloques.flatMap(({ instrucciones }) =>
      instrucciones.filter((instruccion) => seCopia(instruccion) !== null).map(({ id }) => id),
    ),
  );
  for (const llamada of pendientes) {
    const bloque = actual.bloques.find(({ instrucciones }) => instrucciones.some(({ id }) => id === llamada));
    const instruccion = bloque?.instrucciones.find(({ id }) => id === llamada);
    const otra = instruccion === undefined ? null : seCopia(instruccion);
    if (bloque !== undefined && instruccion !== undefined && otra !== null)
      actual = copiarEn(actual, bloque, instruccion, otra);
  }
  return actual;
}

function copiarEn(funcion: FuncionIr, bloque: Bloque, llamada: Instruccion, otra: FuncionIr): FuncionIr {
  const lugar = bloque.instrucciones.indexOf(llamada);
  const primerRegistro = funcion.registros.length;
  const primerBloque = 1 + Math.max(...funcion.bloques.map(({ id }) => id));
  const primerId = siguienteId(funcion);
  const resto = primerBloque + 1 + Math.max(...otra.bloques.map(({ id }) => id));
  // Cada copia lleva su número, para que sus bloques y sus variables no se llamen como los de otra.
  const nombrados = [...funcion.bloques, ...funcion.registros].flatMap(({ nombre: suyo }) =>
    suyo.startsWith(`${otra.nombre}.`) ? [Number.parseInt(suyo.slice(otra.nombre.length + 1), 10)] : [],
  );
  const copia = 1 + Math.max(0, ...nombrados);
  const nombre = (parte: string): string => `${otra.nombre}.${copia}.${parte}`;
  const suyos = otra.registros.map((registro) =>
    registro.nombre === '' ? registro : { ...registro, nombre: nombre(registro.nombre) },
  );

  const pasados = new Map(otra.parametros.map((parametro, i) => [parametro, en(llamada.operandos, i)]));
  const traducir = (operando: Operando): Operando => {
    if (operando.clase !== 'registro') return operando;
    return (
      pasados.get(operando.registro) ?? { clase: 'registro', registro: primerRegistro + operando.registro }
    );
  };
  const abre = (operacion: 'abre' | 'cierra', id: number): Instruccion => ({
    ...llamada,
    id,
    operacion,
    destino: null,
    operandos: [],
    datos: [otra.niveles],
  });
  const vueltas: { readonly bloque: number; readonly valor: Operando | null }[] = [];
  const copiados = otra.bloques.map((suyo, i): Bloque => {
    const id = primerBloque + suyo.id;
    const instrucciones = suyo.instrucciones.map((instruccion) => ({
      ...instruccion,
      id: primerId + instruccion.id,
      destino: instruccion.destino === null ? null : primerRegistro + instruccion.destino,
      operandos: instruccion.operandos.map(traducir),
      vienen: instruccion.vienen.map((desde) => primerBloque + desde),
    }));
    const cabeza = i === 0 ? [abre('abre', primerId + siguienteId(otra))] : [];
    const { final } = suyo;
    const datos = { id, nombre: nombre(suyo.nombre), instrucciones: [...cabeza, ...instrucciones] };
    if (final.clase === 'devuelve') {
      vueltas.push({ bloque: id, valor: final.valor === null ? null : traducir(final.valor) });
      return { ...datos, final: { clase: 'salta', a: resto, nodo: final.nodo } };
    }
    if (final.clase === 'salta') return { ...datos, final: { ...final, a: primerBloque + final.a } };
    const [cierto, falso] = [primerBloque + final.cierto, primerBloque + final.falso];
    return { ...datos, final: { ...final, condicion: traducir(final.condicion), cierto, falso } };
  });
  const idDeCierre = primerId + siguienteId(otra) + 1;
  const resultado: readonly Instruccion[] =
    llamada.destino === null
      ? []
      : [
          {
            ...llamada,
            operacion: 'phi',
            datos: [],
            operandos: vueltas.map(({ valor }) => valor ?? constante(null)),
            vienen: vueltas.map(({ bloque: desde }) => desde),
            segura: true,
          },
        ];
  const antes: Bloque = {
    ...bloque,
    instrucciones: bloque.instrucciones.slice(0, lugar),
    final: { clase: 'salta', a: primerBloque + en(otra.bloques, 0).id, nodo: llamada.nodo },
  };
  const despues: Bloque = {
    id: resto,
    nombre: nombre('vuelve'),
    instrucciones: [...resultado, abre('cierra', idDeCierre), ...bloque.instrucciones.slice(lugar + 1)],
    final: bloque.final,
  };
  // A los bloques siguientes se llega ahora desde el trozo de después.
  const seguian = new Set(sucesoresDe(bloque.final));
  const bloques = funcion.bloques.flatMap((uno): readonly Bloque[] => {
    const partido = uno.id === bloque.id ? antes : uno;
    const llegado = seguian.has(uno.id)
      ? {
          ...partido,
          instrucciones: partido.instrucciones.map((instruccion) => ({
            ...instruccion,
            vienen: instruccion.vienen.map((desde) => (desde === bloque.id ? resto : desde)),
          })),
        }
      : partido;
    return uno.id === bloque.id ? [llegado, ...copiados, despues] : [llegado];
  });
  return { ...funcion, registros: [...funcion.registros, ...suyos], bloques };
}

// Cuentas sencillas

/** Quita las cuentas que no cambian nada, como sumar cero o negar dos veces. */
export function simplificarCuentas(funcion: FuncionIr): FuncionIr {
  const definen = new Map(
    funcion.bloques.flatMap(({ instrucciones }) =>
      instrucciones.flatMap((instruccion) =>
        instruccion.destino === null ? [] : [[instruccion.destino, instruccion] as const],
      ),
    ),
  );
  const cambios = new Map<number, Operando>();
  for (const instruccion of definen.values()) {
    const sencillo = masSencillo(instruccion, (operando) =>
      operando.clase === 'registro' ? definen.get(operando.registro) : undefined,
    );
    if (sencillo !== null && instruccion.destino !== null) cambios.set(instruccion.destino, sencillo);
  }
  // La cuenta cambiada ya no la usa nadie. Si no podía fallar con ese dato, se puede quitar.
  const cambiadas = new Set(cambios.keys());
  return quitarMuertas(
    sustituir(
      conInstrucciones(funcion, (instrucciones) =>
        instrucciones.filter(({ destino }) => destino === null || !cambiadas.has(destino)),
      ),
      cambios,
    ),
  );
}

/**
 * El valor que deja igual al otro. Con `Num`, sumar 0.0 cambia -0.0 en 0.0, así que no está. Restarlo no cambia
 * nada, y multiplicar o dividir por 1.0 tampoco, ni siquiera `nan`.
 */
const SIN_EFECTO_DELANTE: ReadonlyMap<Operacion, readonly (bigint | number)[]> = new Map([
  ['SUMA_E', [0n]],
  ['MUL_E', [1n]],
  ['MUL_N', [1]],
]);
const SIN_EFECTO_DETRAS: ReadonlyMap<Operacion, readonly (bigint | number)[]> = new Map([
  ...SIN_EFECTO_DELANTE,
  ['RESTA_E', [0n]],
  ['DIV_E', [1n]],
  ['DIV_N', [1]],
  ['RESTA_N', [0]],
]);

function masSencillo(
  { operacion, operandos }: Instruccion,
  definicion: (operando: Operando) => Instruccion | undefined,
): Operando | null {
  const [a, b] = operandos;
  if (a === undefined) return null;
  const es = (operando: Operando | undefined, valor: bigint | number): boolean =>
    operando?.clase === 'constante' && Object.is(operando.valor, valor);
  if (operacion === 'NO' || operacion === 'NEG_N') {
    const dentro = definicion(a);
    return dentro?.operacion === operacion ? (dentro.operandos[0] ?? null) : null;
  }
  if (operacion === 'MUL_E' && (es(a, 0n) || es(b, 0n))) return constante(0n);
  if (SIN_EFECTO_DETRAS.get(operacion)?.some((valor) => es(b, valor)) === true) return a;
  return b !== undefined && SIN_EFECTO_DELANTE.get(operacion)?.some((valor) => es(a, valor)) === true
    ? b
    : null;
}

// La lista

export const NOMBRES_DE_PASES = [
  'constantes',
  'copias',
  'sencillas',
  'repetidas',
  'muertas',
  'caminos',
  'bucles',
  'copiar',
] as const;
export type NombreDePase = (typeof NOMBRES_DE_PASES)[number];

export const PASES: Readonly<Record<NombreDePase, (funcion: FuncionIr, programa: ProgramaIr) => FuncionIr>> =
  {
    constantes: propagarConstantes,
    copias: propagarCopias,
    sencillas: simplificarCuentas,
    repetidas: reutilizarCuentas,
    muertas: quitarMuertas,
    caminos: simplificarCaminos,
    bucles: sacarDeLosBucles,
    copiar: copiarFunciones,
  };

/** El programa con todas sus funciones en forma SSA, que es como lo esperan los pases y el generador de código. */
export const enSsa = (programa: ProgramaIr): ProgramaIr => ({
  ...programa,
  funciones: new Map(
    Array.from(programa.funciones, ([nodo, funcion]) => [nodo, construirSsa(funcion)] as const),
  ),
});

/** Aplica unos pases a todo el programa, en ese orden. */
export const optimizar = (programa: ProgramaIr, pases: readonly NombreDePase[]): ProgramaIr =>
  pases.reduce<ProgramaIr>(
    (antes, pase) => ({
      ...antes,
      funciones: new Map(
        Array.from(antes.funciones, ([nodo, funcion]) => [nodo, PASES[pase](funcion, antes)]),
      ),
    }),
    programa,
  );

/** Lo que hay que contar de una función para ver qué le ha hecho un pase. */
export interface Diferencias {
  /** Instrucciones y últimas líneas, escritas. */
  readonly quita: readonly string[];
  readonly pone: readonly string[];
  /** Instrucciones que siguen igual en otro bloque que ya estaba o que es nuevo. */
  readonly mueve: readonly { readonly texto: string; readonly de: string; readonly a: string }[];
  /** Bloques que ya no están. `con` es el bloque al que han ido sus instrucciones, si alguna queda. */
  readonly desaparece: readonly { readonly bloque: string; readonly con: string | null }[];
  readonly aparece: readonly string[];
  /** Si no ha cambiado nada de nada. */
  readonly iguales: boolean;
}

interface Linea {
  readonly texto: string;
  readonly bloque: Bloque;
}

/** Cada instrucción por su número, y la última línea de cada bloque por el del bloque. */
function lineasDe(funcion: FuncionIr): {
  readonly instrucciones: ReadonlyMap<number, Linea>;
  readonly finales: ReadonlyMap<number, Linea>;
} {
  const { bloques } = funcion;
  return {
    instrucciones: new Map(
      bloques.flatMap((bloque) =>
        bloque.instrucciones.map(
          (una) => [una.id, { texto: escribirInstruccion(funcion, una), bloque }] as const,
        ),
      ),
    ),
    finales: new Map(
      bloques.map((bloque) => [bloque.id, { texto: escribirFinal(funcion, bloque.final), bloque }]),
    ),
  };
}

export function loQueCambia(antes: FuncionIr, despues: FuncionIr): Diferencias {
  const [viejas, nuevas] = [lineasDe(antes), lineasDe(despues)];
  const textosDe = (unas: ReadonlyMap<number, Linea>, otras: ReadonlyMap<number, Linea>): readonly string[] =>
    Array.from(unas).flatMap(([id, { texto }]) => (otras.get(id)?.texto === texto ? [] : [texto]));
  // De un bloque que desaparece o que es nuevo ya se habla aparte: su última línea no se cuenta suelta.
  const comunes = (
    unos: ReadonlyMap<number, Linea>,
    otros: ReadonlyMap<number, Linea>,
  ): ReadonlyMap<number, Linea> => new Map(Array.from(unos).filter(([id]) => otros.has(id)));
  const [finalesViejos, finalesNuevos] = [
    comunes(viejas.finales, nuevas.finales),
    comunes(nuevas.finales, viejas.finales),
  ];
  const mudanzas = Array.from(viejas.instrucciones).flatMap(([id, { texto, bloque }]) => {
    const ahora = nuevas.instrucciones.get(id);
    return ahora === undefined || ahora.bloque.id === bloque.id ? [] : [{ texto, de: bloque, a: ahora }];
  });
  return {
    quita: [
      ...textosDe(viejas.instrucciones, nuevas.instrucciones),
      ...textosDe(finalesViejos, finalesNuevos),
    ],
    pone: [
      ...textosDe(nuevas.instrucciones, viejas.instrucciones),
      ...textosDe(finalesNuevos, finalesViejos),
    ],
    mueve: mudanzas
      .filter(({ de, a, texto }) => nuevas.finales.has(de.id) && a.texto === texto)
      .map(({ texto, de, a }) => ({ texto, de: de.nombre, a: a.bloque.nombre })),
    desaparece: antes.bloques
      .filter(({ id }) => !nuevas.finales.has(id))
      .map(({ id, nombre }) => ({
        bloque: nombre,
        con: mudanzas.find(({ de }) => de.id === id)?.a.bloque.nombre ?? null,
      })),
    aparece: despues.bloques.filter(({ id }) => !viejas.finales.has(id)).map(({ nombre }) => nombre),
    iguales: escribirFuncionIr(antes) === escribirFuncionIr(despues),
  };
}
