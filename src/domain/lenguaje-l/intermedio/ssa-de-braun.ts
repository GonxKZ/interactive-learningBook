/**
 * La forma SSA sin calcular antes la dominancia, con el método de Braun, Buchwald, Hack, Leißa, Mallon y
 * Zwinkau.
 */
import { buscar, en } from '../tablas.ts';
import { calcularDominancia } from './dominancia.ts';
import { INDEFINIDO, enRegistro, registrosDe, sucesoresDe, type FuncionIr, type Operando } from './ir.ts';
import {
  Versiones,
  cambiarFinal,
  mismoOperando,
  phiNueva,
  siguienteId,
  sonVariables,
  type LecturaResuelta,
  type VersionNueva,
} from './ssa.ts';

export type SucesoDeBraun =
  | { readonly tipo: 'entra'; readonly bloque: number }
  | { readonly tipo: 'sale'; readonly bloque: number }
  /**
   * Busca qué versión de una variable llega a un bloque. `porque`: la ha cambiado él, solo se llega desde un
   * sitio, se llega desde varios, todavía falta alguno por traducir o no se llega desde ninguno.
   */
  | {
      readonly tipo: 'busca';
      readonly registro: number;
      readonly bloque: number;
      readonly porque: 'suya' | 'uno' | 'varios' | 'abierto' | 'nadie';
    }
  | VersionNueva
  | LecturaResuelta
  /** Pone una `phi`, todavía sin operandos. */
  | {
      readonly tipo: 'abre';
      readonly registro: number;
      readonly nuevo: number;
      readonly bloque: number;
      readonly id: number;
      readonly vienen: readonly number[];
    }
  /** Todos los operandos de la `phi` son el mismo, o ella: se quita, y donde se leía queda `por`. */
  | {
      readonly tipo: 'sobra';
      readonly nuevo: number;
      readonly por: Operando;
      readonly bloque: number;
      readonly id: number;
    }
  /** Ya se han traducido todos los bloques desde los que se llega a este. */
  | { readonly tipo: 'sella'; readonly bloque: number };

interface PhiAbierta {
  readonly id: number;
  readonly registro: number;
  readonly destino: number;
  readonly bloque: number;
  operandos: Operando[];
}

/**
 * Buscar un valor puede pedir otra búsqueda en cada bloque anterior. Con miles de `si` seguidos no cabrían en la
 * pila de JavaScript, así que cada búsqueda es un generador que cede la siguiente y espera lo que dé.
 */
interface Busqueda extends Generator<Busqueda, Operando, Operando> {}

function resolver(primera: Busqueda): Operando {
  const abiertas = [primera];
  let hallado = INDEFINIDO;
  for (let actual = abiertas.at(-1); actual !== undefined; actual = abiertas.at(-1)) {
    const paso = actual.next(hallado);
    if (paso.done === true) {
      abiertas.pop();
      hallado = paso.value;
    } else abiertas.push(paso.value);
  }
  return hallado;
}

/**
 * Recorre los bloques en el orden en que salen del programa, sin calcular antes la dominancia. Cuando una
 * lectura llega a un bloque cuyos anteriores no se conocen todos, deja una `phi` a medias, y la acaba al
 * sellarlo. Las que resultan innecesarias se quitan.
 */
export function construirSsaDeBraun(
  funcion: FuncionIr,
  avisar: (suceso: SucesoDeBraun) => void = () => undefined,
): FuncionIr {
  const variables = sonVariables(funcion);
  const versiones = new Versiones(funcion);
  const { llegan, orden } = calcularDominancia(funcion.bloques);
  const alcanzables = new Set(orden);
  const bloques = funcion.bloques.filter(({ id }) => alcanzables.has(id));
  let siguiente = siguienteId(funcion);

  const suyas = new Map(bloques.map(({ id }) => [id, new Map<number, Operando>()]));
  const phis = new Map<number, PhiAbierta>();
  const aMedias = new Map(bloques.map(({ id }): [number, PhiAbierta[]] => [id, []]));
  const llenos = new Set<number>();
  const sellados = new Set<number>();
  /** Por quién se cambia cada phi quitada. */
  const cambios = new Map<number, Operando>();
  const alFinal = (operando: Operando): Operando => {
    let actual = operando;
    while (actual.clase === 'registro') {
      const otro = cambios.get(actual.registro);
      if (otro === undefined) break;
      actual = otro;
    }
    return actual;
  };

  const abrirPhi = (registro: number, bloque: number): PhiAbierta => {
    const id = siguiente;
    siguiente += 1;
    const phi = { id, registro, destino: versiones.nueva(registro), bloque, operandos: [] };
    phis.set(phi.destino, phi);
    const vienen = buscar(llegan, bloque);
    avisar({ tipo: 'abre', registro, nuevo: phi.destino, bloque, id, vienen });
    return phi;
  };

  /** Si todos los operandos son el mismo, la phi es él. Al quitarla, las que la usaban pueden sobrar también. */
  function* quitarSiSobra(phi: PhiAbierta): Busqueda {
    const distintos: Operando[] = [];
    for (const operando of phi.operandos.map(alFinal)) {
      const esElla = operando.clase === 'registro' && operando.registro === phi.destino;
      const esOtro = distintos.every((visto) => !mismoOperando(visto, operando));
      if (!esElla && esOtro) distintos.push(operando);
    }
    const [unico = INDEFINIDO, ...mas] = distintos;
    if (mas.length > 0) return enRegistro(phi.destino);
    cambios.set(phi.destino, unico);
    phis.delete(phi.destino);
    avisar({ tipo: 'sobra', nuevo: phi.destino, por: unico, bloque: phi.bloque, id: phi.id });
    for (const otra of Array.from(phis.values())) {
      const laUsa = registrosDe(otra.operandos).includes(phi.destino);
      if (laUsa && phis.has(otra.destino)) yield quitarSiSobra(otra);
    }
    return alFinal(unico);
  }

  function* completar(phi: PhiAbierta): Busqueda {
    const { id, registro, bloque } = phi;
    const leidos: Operando[] = [];
    for (const [lugar, anterior] of buscar(llegan, bloque).entries()) {
      const valor = yield leer(registro, anterior);
      avisar({ tipo: 'lectura', registro, valor, bloque, instruccion: id, lugar });
      leidos.push(valor);
    }
    // Un operando ya leído puede ser una `phi` que se ha quitado mientras se leían los demás.
    phi.operandos = leidos.map(alFinal);
    return yield quitarSiSobra(phi);
  }

  function* leer(registro: number, bloque: number): Busqueda {
    const variablesSuyas = buscar(suyas, bloque);
    const suya = variablesSuyas.get(registro);
    if (suya !== undefined) {
      avisar({ tipo: 'busca', registro, bloque, porque: 'suya' });
      return alFinal(suya);
    }
    const anteriores = buscar(llegan, bloque);
    if (!sellados.has(bloque)) {
      avisar({ tipo: 'busca', registro, bloque, porque: 'abierto' });
      const phi = abrirPhi(registro, bloque);
      buscar(aMedias, bloque).push(phi);
      variablesSuyas.set(registro, enRegistro(phi.destino));
      return enRegistro(phi.destino);
    }
    const [anterior] = anteriores;
    if (anterior === undefined) {
      avisar({ tipo: 'busca', registro, bloque, porque: 'nadie' });
      return INDEFINIDO;
    }
    if (anteriores.length === 1) {
      avisar({ tipo: 'busca', registro, bloque, porque: 'uno' });
      const valor = yield leer(registro, anterior);
      variablesSuyas.set(registro, valor);
      return valor;
    }
    avisar({ tipo: 'busca', registro, bloque, porque: 'varios' });
    // La phi se apunta antes de mirar los caminos. Si alguno vuelve aquí, la encuentra y no da vueltas sin fin.
    const phi = abrirPhi(registro, bloque);
    variablesSuyas.set(registro, enRegistro(phi.destino));
    const valor = yield completar(phi);
    variablesSuyas.set(registro, valor);
    return valor;
  }

  const posicion = new Map(bloques.map(({ id }, lugar) => [id, lugar]));
  const sellarLosQueSePueda = (candidatos: readonly number[]): void => {
    for (const id of candidatos) {
      if (sellados.has(id) || !buscar(llegan, id).every((anterior) => llenos.has(anterior))) continue;
      sellados.add(id);
      avisar({ tipo: 'sella', bloque: id });
      for (const phi of buscar(aMedias, id)) resolver(completar(phi));
    }
  };

  const parametros = funcion.parametros.map((registro, lugar) => {
    if (!variables.has(registro)) return registro;
    const nuevo = versiones.nueva(registro);
    const entrada = en(bloques, 0).id;
    buscar(suyas, entrada).set(registro, enRegistro(nuevo));
    avisar({ tipo: 'version', registro, nuevo, bloque: entrada, por: 'parametro', cual: lugar });
    return nuevo;
  });
  sellarLosQueSePueda(bloques.map(({ id }) => id));
  const traducidos = bloques.map((bloque) => {
    const { id } = bloque;
    avisar({ tipo: 'entra', bloque: id });
    const traducir =
      (instruccion: number | null) =>
      (operando: Operando, lugar: number): Operando => {
        if (operando.clase !== 'registro' || !variables.has(operando.registro)) return operando;
        const { registro } = operando;
        const valor = resolver(leer(registro, id));
        avisar({ tipo: 'lectura', registro, valor, bloque: id, instruccion, lugar });
        return valor;
      };
    const instrucciones = bloque.instrucciones.map((instruccion) => {
      const operandos = instruccion.operandos.map(traducir(instruccion.id));
      const { destino } = instruccion;
      if (destino === null || !variables.has(destino)) return { ...instruccion, operandos };
      const nuevo = versiones.nueva(destino);
      buscar(suyas, id).set(destino, enRegistro(nuevo));
      const cual = instruccion.id;
      avisar({ tipo: 'version', registro: destino, nuevo, bloque: id, por: 'instruccion', cual });
      return { ...instruccion, operandos, destino: nuevo };
    });
    const leerAlFinal = traducir(null);
    const final = cambiarFinal(bloque.final, (operando) => leerAlFinal(operando, 0));
    avisar({ tipo: 'sale', bloque: id });
    llenos.add(id);
    // Solo puede faltarle este a uno de los que van detrás.
    sellarLosQueSePueda(
      sucesoresDe(bloque.final).toSorted((a, b) => buscar(posicion, a) - buscar(posicion, b)),
    );
    return { ...bloque, instrucciones, final };
  });

  const puestas = Array.from(phis.values());
  return {
    ...funcion,
    parametros,
    registros: versiones.registros,
    bloques: traducidos.map((bloque) => {
      const vienen = buscar(llegan, bloque.id);
      const deAqui = puestas
        .filter((phi) => phi.bloque === bloque.id)
        .map(({ id, destino, operandos }) =>
          phiNueva(id, destino, operandos.map(alFinal), vienen, bloque.final.nodo),
        );
      const cambiadas = bloque.instrucciones.map((instruccion) => ({
        ...instruccion,
        operandos: instruccion.operandos.map(alFinal),
      }));
      return {
        ...bloque,
        instrucciones: [...deAqui, ...cambiadas],
        final: cambiarFinal(bloque.final, alFinal),
      };
    }),
  };
}
