/**
 * El reparto de registros: de los que hagan falta a los que tiene la máquina.
 *
 * Dos valores vivos a la vez no pueden compartir registro. Lo que no cabe se derrama: vive en la pila, y se
 * carga y se guarda alrededor de cada uso. Hay dos métodos. El de George y Appel colorea el grafo de
 * interferencia y va fundiendo copias; el barrido lineal recorre los intervalos de vida una sola vez.
 */
import { buscar, en } from '../tablas.ts';
import { vivas } from './analisis-de-flujo.ts';
import { resolverFlujo } from './flujo.ts';
import {
  cambiarOperando,
  operandosDeFinal,
  registrosDe,
  type FuncionIr,
  type Instruccion,
  type Operando,
  type RegistroVirtual,
} from './ir.ts';
import { buclesDe } from './pases.ts';
import { cambiarFinal, siguienteId } from './ssa.ts';

/** Los registros de la máquina que puede ocupar cada registro virtual, por su número. */
export type Permitidos = (registro: number, funcion: FuncionIr) => readonly number[];

export interface OpcionesDeReparto {
  readonly metodo: 'coloreado' | 'barrido' | 'barrido-con-huecos';
  /** Cuántos registros tiene la máquina, o cuáles valen para cada uno. */
  readonly registros: number | Permitidos;
}

export type SucesoDeReparto =
  /** Vuelve a empezar, ya con las cargas y las guardas de lo que se ha derramado. */
  | { readonly tipo: 'ronda'; readonly ronda: number; readonly funcion: FuncionIr }
  | { readonly tipo: 'interfieren'; readonly uno: number; readonly otro: number }
  /** Tiene menos vecinos que registros hay: tendrá sitio seguro, así que se aparta y se deja para el final. */
  | { readonly tipo: 'aparta'; readonly registro: number; readonly vecinos: number }
  /** La copia sobra: los dos son desde ahora el mismo. */
  | { readonly tipo: 'funde'; readonly uno: number; readonly otro: number }
  /** Fundirlos podría dejar el grafo sin colores, así que la copia se queda. */
  | { readonly tipo: 'renuncia'; readonly registro: number }
  /** Tiene demasiados vecinos. Se aparta igual, por si al final queda sitio. */
  | { readonly tipo: 'arriesga'; readonly registro: number; readonly coste: number }
  | { readonly tipo: 'intervalo'; readonly registro: number; readonly tramos: readonly Tramo[] }
  | { readonly tipo: 'asigna'; readonly registro: number; readonly fisico: number }
  /**
   * El barrido no encuentra ninguno libre para `por` y se lo quita a otro que vive hasta más tarde. `obligado`:
   * es de una carga o de una guarda, que no pueden ir en la pila, y se lo quita aunque viva menos.
   */
  | {
      readonly tipo: 'echa';
      readonly registro: number;
      readonly por: number;
      readonly fisico: number;
      readonly obligado: boolean;
    }
  | { readonly tipo: 'derrama'; readonly registro: number; readonly hueco: number };
type Avisar = (suceso: SucesoDeReparto) => void;

export interface Reparto {
  /** La función con las cargas y las guardas que ha habido que añadir. */
  readonly funcion: FuncionIr;
  /** Qué registro de la máquina tiene cada registro virtual. */
  readonly fisicos: ReadonlyMap<number, number>;
  /** Cuántos huecos de la pila hacen falta. */
  readonly huecos: number;
  readonly rondas: number;
}

// Quién interfiere con quién

interface Vidas {
  readonly vecinos: ReadonlyMap<number, Set<number>>;
  readonly copias: readonly (readonly [destino: number, origen: number])[];
  /** Cuánto cuesta derramar cada uno: sus lecturas y sus escrituras, diez veces más por cada bucle. */
  readonly costes: ReadonlyMap<number, number>;
}

/** Los parámetros que llegan en un registro. */
const enRegistros = ({ parametros, enPila }: FuncionIr): readonly number[] =>
  parametros.filter((_, lugar) => enPila[lugar] === undefined);

function calcularVidas(funcion: FuncionIr): Vidas {
  const { despues, antes } = resolverFlujo(funcion, vivas(funcion));
  const bucles = buclesDe(funcion);
  const vecinos = new Map<number, Set<number>>();
  const costes = new Map<number, number>();
  const copias: (readonly [number, number])[] = [];
  const suyos = (registro: number): Set<number> => {
    const conocidos = vecinos.get(registro) ?? new Set();
    vecinos.set(registro, conocidos);
    return conocidos;
  };
  const chocan = (uno: number, otro: number): void => {
    if (uno === otro) return;
    suyos(uno).add(otro);
    suyos(otro).add(uno);
  };
  for (const { id, instrucciones, final } of funcion.bloques) {
    const veces = 10 ** bucles.filter(({ bloques }) => bloques.has(id)).length;
    const contar = (registros: readonly number[]): void => {
      for (const registro of registros) costes.set(registro, (costes.get(registro) ?? 0) + veces);
    };
    const vivos = new Set([...buscar(despues, id), ...registrosDe(operandosDeFinal(final))]);
    contar(registrosDe(operandosDeFinal(final)));
    for (const { operacion, destino, operandos } of instrucciones.toReversed()) {
      const leidos = registrosDe(operandos);
      if (destino !== null) {
        suyos(destino);
        contar([destino]);
        const [origen] = leidos;
        const esCopia = operacion === 'copia' && origen !== undefined;
        if (esCopia) copias.push([destino, origen]);
        // En una copia los dos valen lo mismo, así que por ella no chocan.
        for (const vivo of vivos) if (!esCopia || vivo !== origen) chocan(destino, vivo);
        vivos.delete(destino);
      }
      contar(leidos);
      for (const leido of leidos) {
        suyos(leido);
        vivos.add(leido);
      }
    }
  }
  const alEntrar = new Set([...(antes.get(en(funcion.bloques, 0).id) ?? []), ...enRegistros(funcion)]);
  for (const uno of alEntrar) {
    suyos(uno);
    for (const otro of alEntrar) chocan(uno, otro);
  }
  return { vecinos, copias, costes };
}

/** Quién interfiere con quién, para dibujarlo. */
export const interferenciasDe = (funcion: FuncionIr): ReadonlyMap<number, ReadonlySet<number>> =>
  calcularVidas(funcion).vecinos;

// El coloreado

/** Los que ha creado un derrame no se vuelven a derramar: su vida ya es lo más corta posible. */
type Intocables = ReadonlySet<number>;
interface Ronda {
  readonly fisicos: ReadonlyMap<number, number>;
  readonly derramados: readonly number[];
}

function colorear(funcion: FuncionIr, permitidos: Permitidos, intocables: Intocables, avisar: Avisar): Ronda {
  const { vecinos: iniciales, copias, costes } = calcularVidas(funcion);
  for (const [uno, suyos] of iniciales)
    for (const otro of suyos) if (uno < otro) avisar({ tipo: 'interfieren', uno, otro });

  const vecinos = new Map(Array.from(iniciales, ([registro, suyos]) => [registro, new Set(suyos)]));
  const opciones = new Map(
    Array.from(vecinos.keys(), (registro) => [registro, permitidos(registro, funcion)]),
  );
  const quedan = new Set(vecinos.keys());
  const fundidos = new Map<number, number>();
  const apartados: number[] = [];
  let pendientes = copias.filter(([destino, origen]) => destino !== origen);

  const quien = (registro: number): number => {
    let actual = registro;
    for (let otro = fundidos.get(actual); otro !== undefined; otro = fundidos.get(actual)) actual = otro;
    return actual;
  };
  const cuantos = (registro: number): number => buscar(opciones, registro).length;
  const cerca = (registro: number): readonly number[] =>
    Array.from(buscar(vecinos, registro)).filter((otro) => quedan.has(otro));
  const tieneSitio = (registro: number): boolean => cerca(registro).length < cuantos(registro);
  const deCopia = (): ReadonlySet<number> => new Set(pendientes.flat());

  /** Se puede fundir si al resultado le quedan menos vecinos difíciles que registros: es la prueba de Briggs. */
  const seFunden = (uno: number, otro: number): boolean => {
    if (buscar(vecinos, uno).has(otro)) return false;
    const comunes = buscar(opciones, uno).filter((fisico) => buscar(opciones, otro).includes(fisico));
    const juntos = new Set([...cerca(uno), ...cerca(otro)]);
    const dificiles = Array.from(juntos).filter((vecino) => {
      const deLosDos = buscar(vecinos, uno).has(vecino) && buscar(vecinos, otro).has(vecino);
      return cerca(vecino).length - (deLosDos ? 1 : 0) >= cuantos(vecino);
    });
    return dificiles.length < comunes.length;
  };
  const fundir = (uno: number, otro: number): void => {
    fundidos.set(otro, uno);
    quedan.delete(otro);
    opciones.set(
      uno,
      buscar(opciones, uno).filter((fisico) => buscar(opciones, otro).includes(fisico)),
    );
    for (const vecino of buscar(vecinos, otro)) {
      buscar(vecinos, uno).add(vecino);
      buscar(vecinos, vecino).add(uno);
    }
    pendientes = pendientes
      .map(([a, b]) => [quien(a), quien(b)] as const)
      .filter(([a, b]) => a !== b && !buscar(vecinos, a).has(b));
    avisar({ tipo: 'funde', uno, otro });
  };
  const apartar = (registro: number): void => {
    quedan.delete(registro);
    apartados.push(registro);
  };

  while (quedan.size > 0) {
    const conCopia = deCopia();
    const lista = Array.from(quedan);
    const facil = lista.find((registro) => !conCopia.has(registro) && tieneSitio(registro));
    if (facil !== undefined) {
      avisar({ tipo: 'aparta', registro: facil, vecinos: cerca(facil).length });
      apartar(facil);
      continue;
    }
    const copia = pendientes.find(([a, b]) => quedan.has(a) && quedan.has(b) && seFunden(a, b));
    if (copia !== undefined) {
      fundir(...copia);
      continue;
    }
    const renuncia = lista.find((registro) => conCopia.has(registro) && tieneSitio(registro));
    if (renuncia !== undefined) {
      pendientes = pendientes.filter((otra) => !otra.includes(renuncia));
      avisar({ tipo: 'renuncia', registro: renuncia });
      continue;
    }
    const coste = (registro: number): number =>
      intocables.has(registro) ? Infinity : (costes.get(registro) ?? 0) / (cerca(registro).length + 1);
    const peor = lista.reduce((uno, otro) => (coste(otro) < coste(uno) ? otro : uno));
    pendientes = pendientes.filter((otra) => !otra.includes(peor));
    avisar({ tipo: 'arriesga', registro: peor, coste: costes.get(peor) ?? 0 });
    apartar(peor);
  }

  const fisicos = new Map<number, number>();
  const derramados: number[] = [];
  for (const registro of apartados.toReversed()) {
    const ocupados = new Set(Array.from(buscar(vecinos, registro), (vecino) => fisicos.get(quien(vecino))));
    const fisico = buscar(opciones, registro).find((uno) => !ocupados.has(uno));
    if (fisico === undefined) derramados.push(registro);
    else {
      fisicos.set(registro, fisico);
      avisar({ tipo: 'asigna', registro, fisico });
    }
  }
  for (const otro of fundidos.keys()) {
    const fisico = fisicos.get(quien(otro));
    if (fisico !== undefined) fisicos.set(otro, fisico);
    else derramados.push(otro);
  }
  return { fisicos, derramados };
}

// El barrido lineal

/** Desde una posición hasta otra, que ya no entra. Cada instrucción tiene dos: cuando lee y cuando escribe. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Los tramos de la función, con los bloques uno detrás de otro, en los que cada registro está vivo. */
export function intervalosDe(funcion: FuncionIr, conHuecos: boolean): ReadonlyMap<number, readonly Tramo[]> {
  const { antes, despues } = resolverFlujo(funcion, vivas(funcion));
  const tramos = new Map<number, Tramo[]>();
  const apuntar = (registro: number, desde: number, hasta: number): void => {
    const suyos = tramos.get(registro) ?? [];
    tramos.set(registro, suyos);
    const ultimo = suyos.at(-1);
    if (ultimo !== undefined && (!conHuecos || ultimo.hasta >= desde)) {
      suyos[suyos.length - 1] = {
        desde: Math.min(ultimo.desde, desde),
        hasta: Math.max(ultimo.hasta, hasta),
      };
    } else suyos.push({ desde, hasta });
  };
  let lugar = 0;
  for (const registro of enRegistros(funcion)) apuntar(registro, 0, 1);
  for (const { id, instrucciones, final } of funcion.bloques) {
    const abiertos = new Map(Array.from(antes.get(id) ?? [], (registro) => [registro, lugar]));
    const ultimaLectura = new Map(abiertos);
    const cerrar = (registro: number): void => {
      const desde = abiertos.get(registro);
      if (desde !== undefined)
        apuntar(registro, desde, Math.max(desde + 1, ultimaLectura.get(registro) ?? 0));
      abiertos.delete(registro);
    };
    for (const { destino, operandos } of instrucciones) {
      for (const registro of registrosDe(operandos)) ultimaLectura.set(registro, lugar + 1);
      if (destino !== null) {
        cerrar(destino);
        abiertos.set(destino, lugar + 1);
        ultimaLectura.set(destino, lugar + 2);
      }
      lugar += 2;
    }
    for (const registro of registrosDe(operandosDeFinal(final))) ultimaLectura.set(registro, lugar + 1);
    lugar += 2;
    for (const registro of despues.get(id) ?? []) ultimaLectura.set(registro, lugar);
    for (const registro of Array.from(abiertos.keys())) cerrar(registro);
  }
  return tramos;
}

/** Si hay un momento en el que los dos están vivos. */
export const sePisan = (unos: readonly Tramo[], otros: readonly Tramo[]): boolean =>
  unos.some((uno) => otros.some((otro) => uno.desde < otro.hasta && otro.desde < uno.hasta));

function barrer(
  funcion: FuncionIr,
  permitidos: Permitidos,
  intocables: Intocables,
  conHuecos: boolean,
  avisar: Avisar,
): Ronda {
  const intervalos = intervalosDe(funcion, conHuecos);
  const empieza = (registro: number): number => buscar(intervalos, registro)[0]?.desde ?? 0;
  const acaba = (registro: number): number => buscar(intervalos, registro).at(-1)?.hasta ?? 0;
  const enOrden = Array.from(intervalos.keys()).sort((a, b) => empieza(a) - empieza(b) || a - b);
  const fisicos = new Map<number, number>();
  const derramados: number[] = [];
  for (const registro of enOrden) {
    const suyos = buscar(intervalos, registro);
    avisar({ tipo: 'intervalo', registro, tramos: suyos });
    const estorban = (fisico: number): readonly number[] =>
      Array.from(fisicos)
        .filter(([otro, suyo]) => suyo === fisico && sePisan(buscar(intervalos, otro), suyos))
        .map(([otro]) => otro);
    const opciones = permitidos(registro, funcion);
    const libre = opciones.find((fisico) => estorban(fisico).length === 0);
    if (libre !== undefined) {
      fisicos.set(registro, libre);
      avisar({ tipo: 'asigna', registro, fisico: libre });
      continue;
    }
    // Se derrama el que acaba más tarde, que es el que más tiempo iba a ocupar el registro.
    const aguanta = (uno: number): number => (intocables.has(uno) ? -1 : acaba(uno));
    const echables = opciones
      .map((fisico) => ({ fisico, echa: estorban(fisico) }))
      .filter(({ echa }) => echa.every((otro) => !intocables.has(otro)))
      .map((opcion) => ({ ...opcion, hasta: Math.min(...opcion.echa.map(acaba)) }));
    const mejor = echables.reduce<(typeof echables)[number] | undefined>(
      (uno, otro) => (uno === undefined || otro.hasta > uno.hasta ? otro : uno),
      undefined,
    );
    if (mejor === undefined || mejor.hasta <= aguanta(registro)) {
      derramados.push(registro);
      continue;
    }
    for (const otro of mejor.echa) {
      avisar({
        tipo: 'echa',
        registro: otro,
        por: registro,
        fisico: mejor.fisico,
        obligado: intocables.has(registro),
      });
      fisicos.delete(otro);
      derramados.push(otro);
    }
    fisicos.set(registro, mejor.fisico);
    avisar({ tipo: 'asigna', registro, fisico: mejor.fisico });
  }
  return { fisicos, derramados };
}

// Los derrames

/** Las instrucciones que leen muchos valores los pueden tomar de la pila, como hace una llamada de verdad. */
const LEEN_DE_LA_PILA = new Set(['llama', 'llama_valor', 'estructura', 'con', 'clausura']);

function derramar(
  funcion: FuncionIr,
  huecoDe: ReadonlyMap<number, number>,
): { readonly funcion: FuncionIr; readonly nuevos: readonly number[] } {
  const registros: RegistroVirtual[] = [...funcion.registros];
  const nuevos: number[] = [];
  let id = siguienteId(funcion);
  const temporal = (registro: number): number => {
    const nuevo = registros.push({ ...en(registros, registro), nombre: '', version: 0 }) - 1;
    nuevos.push(nuevo);
    return nuevo;
  };
  const mover = (
    modelo: Pick<Instruccion, 'nodo' | 'sitio'>,
    operacion: 'de_la_pila' | 'a_la_pila',
    registro: Operando,
    hueco: number,
  ): Instruccion => {
    id += 1;
    const carga = operacion === 'de_la_pila' && registro.clase === 'registro';
    return {
      id: id - 1,
      operacion,
      destino: carga ? registro.registro : null,
      operandos: carga ? [] : [registro],
      datos: [hueco],
      vienen: [],
      nodo: modelo.nodo,
      sitio: modelo.sitio,
      segura: true,
    };
  };
  const huecoDeOperando = (operando: Operando): number | undefined =>
    operando.clase === 'registro' ? huecoDe.get(operando.registro) : undefined;
  /** Cambia por registros nuevos lo derramado que lee una instrucción, y deja en `cargas` cómo llega a ellos. */
  const cargarLoSuyo = (
    operandos: readonly Operando[],
    modelo: Pick<Instruccion, 'nodo' | 'sitio'>,
    cargas: Instruccion[],
  ): readonly Operando[] => {
    const cargados = new Map<number, Operando>();
    const cargar = (operando: Operando): Operando => {
      const hueco = huecoDeOperando(operando);
      if (hueco === undefined || operando.clase !== 'registro') return operando;
      const ya = cargados.get(hueco);
      if (ya !== undefined) return ya;
      const registro: Operando = { clase: 'registro', registro: temporal(operando.registro) };
      cargados.set(hueco, registro);
      cargas.push(mover(modelo, 'de_la_pila', registro, hueco));
      return registro;
    };
    return operandos.map((operando) => cambiarOperando(operando, cargar));
  };

  const reescribir = (instruccion: Instruccion): readonly Instruccion[] => {
    const { operacion, destino, operandos } = instruccion;
    const aHueco = destino === null ? undefined : huecoDe.get(destino);
    const [primero] = operandos;
    if (operacion === 'copia' && primero !== undefined) {
      const deHueco = huecoDeOperando(primero);
      if (aHueco !== undefined && deHueco === undefined)
        return [mover(instruccion, 'a_la_pila', primero, aHueco)];
      if (aHueco === undefined && deHueco !== undefined && destino !== null)
        return [mover(instruccion, 'de_la_pila', { clase: 'registro', registro: destino }, deHueco)];
    }
    const cargas: Instruccion[] = [];
    const nuevosOperandos = LEEN_DE_LA_PILA.has(operacion)
      ? operandos.map((operando): Operando => {
          const hueco = huecoDeOperando(operando);
          if (hueco === undefined || operando.clase !== 'registro') return operando;
          return { clase: 'hueco', hueco, tipo: en(registros, operando.registro).tipo };
        })
      : cargarLoSuyo(operandos, instruccion, cargas);
    if (aHueco === undefined || destino === null)
      return [...cargas, { ...instruccion, operandos: nuevosOperandos }];
    const resultado = temporal(destino);
    return [
      ...cargas,
      { ...instruccion, operandos: nuevosOperandos, destino: resultado },
      mover(instruccion, 'a_la_pila', { clase: 'registro', registro: resultado }, aHueco),
    ];
  };

  // Un parámetro derramado no pasa por ningún registro: quien llama lo deja ya en su hueco.
  const enPila = { ...funcion.enPila };
  for (const [lugar, parametro] of funcion.parametros.entries()) {
    const hueco = huecoDe.get(parametro);
    if (hueco !== undefined) enPila[lugar] = hueco;
  }
  const modelo = { nodo: funcion.nodo, sitio: { linea: 1, columna: 1 } };
  const bloques = funcion.bloques.map((bloque) => {
    const instrucciones = bloque.instrucciones.flatMap(reescribir);
    const delFinal = { ...modelo, nodo: bloque.final.nodo };
    const final = cambiarFinal(bloque.final, (operando) => {
      const [nuevo = operando] = cargarLoSuyo([operando], delFinal, instrucciones);
      return nuevo;
    });
    return { ...bloque, instrucciones, final };
  });
  return { funcion: { ...funcion, enPila, registros, bloques }, nuevos };
}

/** Reparte los registros de una función que ya no tiene `phi`. */
export function repartir(
  funcion: FuncionIr,
  { metodo, registros }: OpcionesDeReparto,
  avisar: Avisar = () => undefined,
): Reparto {
  const permitidos: Permitidos =
    typeof registros === 'number'
      ? () => Array.from({ length: registros }, (_, fisico) => fisico)
      : registros;
  const intocables = new Set<number>();
  let actual = funcion;
  let huecos = 0;
  for (let ronda = 1; ; ronda += 1) {
    avisar({ tipo: 'ronda', ronda, funcion: actual });
    const { fisicos, derramados } =
      metodo === 'coloreado'
        ? colorear(actual, permitidos, intocables, avisar)
        : barrer(actual, permitidos, intocables, metodo === 'barrido-con-huecos', avisar);
    if (derramados.length === 0) return { funcion: actual, fisicos, huecos, rondas: ronda };
    const nuevos = derramados.filter((registro) => !intocables.has(registro));
    if (nuevos.length === 0) throw new RangeError('No hay registros ni para una sola instrucción.');
    const huecoDe = new Map<number, number>();
    for (const registro of nuevos) {
      huecoDe.set(registro, huecos);
      avisar({ tipo: 'derrama', registro, hueco: huecos });
      huecos += 1;
    }
    const derramada = derramar(actual, huecoDe);
    actual = derramada.funcion;
    for (const registro of derramada.nuevos) intocables.add(registro);
  }
}

/** La función con los registros de la máquina en vez de los suyos. Las copias de uno a sí mismo desaparecen. */
export function conFisicos({ funcion, fisicos }: Reparto): FuncionIr {
  const cuantos = 1 + Math.max(-1, ...fisicos.values());
  const cambiar = (operando: Operando): Operando =>
    cambiarOperando(operando, (uno) =>
      uno.clase === 'registro' ? { clase: 'registro', registro: buscar(fisicos, uno.registro) } : uno,
    );
  const registros = Array.from({ length: cuantos }, (_, fisico): RegistroVirtual => ({
    nombre: `r${fisico}`,
    tipo: 'i64',
    version: 0,
  }));
  return {
    ...funcion,
    registros,
    parametros: funcion.parametros.map((parametro, lugar) =>
      funcion.enPila[lugar] !== undefined ? -1 : buscar(fisicos, parametro),
    ),
    bloques: funcion.bloques.map((bloque) => ({
      ...bloque,
      instrucciones: bloque.instrucciones
        .map((instruccion) => ({
          ...instruccion,
          operandos: instruccion.operandos.map(cambiar),
          destino: instruccion.destino === null ? null : buscar(fisicos, instruccion.destino),
        }))
        .filter(({ operacion, destino, operandos: [origen] }) => {
          const esLaMisma = origen?.clase === 'registro' && origen.registro === destino;
          return operacion !== 'copia' || !esLaMisma;
        }),
      final: cambiarFinal(bloque.final, cambiar),
    })),
  };
}

/** Las veces que se carga y se guarda en la pila, contando una por instrucción escrita. */
export function derramesDe({ bloques }: FuncionIr): { readonly cargas: number; readonly guardas: number } {
  const todas = bloques.flatMap(({ instrucciones }) => instrucciones);
  return {
    cargas: todas.filter(({ operacion }) => operacion === 'de_la_pila').length,
    guardas: todas.filter(({ operacion }) => operacion === 'a_la_pila').length,
  };
}
