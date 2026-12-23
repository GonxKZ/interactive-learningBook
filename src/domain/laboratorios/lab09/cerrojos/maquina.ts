/**
 * La máquina que ejecuta los algoritmos: hilos con sus registros, una memoria, un búfer de escrituras por
 * núcleo si es x86, los cerrojos de la biblioteca y los que duermen en el núcleo.
 *
 * Con `en-orden` cada escritura llega en el acto. Con `x86`, como en x86-TSO (Sewell y otros, 2010), espera
 * en el búfer, el hilo que la hizo la ve antes que nadie, y las operaciones indivisibles no se hacen hasta
 * que el búfer está vacío.
 */
import {
  cumple,
  esDeUnoEnUno,
  evaluar,
  resolver,
  seCumple,
  type Algoritmo,
  type Condicion,
  type Linea,
  type Registros,
} from './programa.ts';
import type { Escritura, Esperando, Freno, Hilo, LecturaPropia, Maquina, Memoria, Suceso } from './tipos.ts';

export interface Avance {
  readonly maquina: Maquina;
  readonly sucesos: readonly Suceso[];
}

export const estaEnMarcha = (avance: Avance | Freno): avance is Avance => 'maquina' in avance;

/** Salta las líneas cuyo `if` no se cumple. */
function saltar(lineas: readonly Linea[], desde: number, registros: Registros): number {
  let linea = desde;
  while (lineas[linea - 1] !== undefined && !cumple(registros, lineas[linea - 1]?.cuando)) linea += 1;
  return linea;
}

export function iniciarMaquina(algoritmo: Algoritmo): Maquina {
  return {
    hilos: algoritmo.hilos.map((lineas) => ({ linea: saltar(lineas, 1, {}), registros: {}, bufer: [] })),
    memoria: algoritmo.inicio,
    cerrojos: Object.fromEntries(
      algoritmo.hilos
        .flat()
        .flatMap((linea) => (linea.tipo === 'tomar' ? [[linea.cerrojo, 0] as const] : [])),
    ),
    dormidos: [],
  };
}

export const lineaDe = ({ hilos }: Algoritmo, { hilos: suyos }: Maquina, hilo: number): Linea | undefined =>
  hilos[hilo - 1]?.[(suyos[hilo - 1]?.linea ?? 0) - 1];

/** Los hilos que están en la sección crítica. */
export const dentro = (algoritmo: Algoritmo, maquina: Maquina): readonly number[] =>
  maquina.hilos.flatMap((_, orden) =>
    lineaDe(algoritmo, maquina, orden + 1)?.tipo === 'dentro' ? [orden + 1] : [],
  );

export const hayDosDentro = (algoritmo: Algoritmo, maquina: Maquina): boolean =>
  esDeUnoEnUno(algoritmo) && dentro(algoritmo, maquina).length > 1;

/** Lo que ve un hilo en un lugar: lo último que tenga en su búfer o, si no hay nada, la memoria. */
export function ver({ hilos, memoria }: Maquina, hilo: number, lugar: string): number {
  const suya = hilos[hilo - 1]?.bufer.findLast((escritura) => escritura.lugar === lugar);
  return suya?.valor ?? memoria[lugar] ?? 0;
}

/** Lo que otro hilo ya ha escrito en un lugar y aún no ha salido de su búfer. */
function sinLlegar({ hilos }: Maquina, hilo: number, lugar: string): LecturaPropia | null {
  for (const [orden, { bufer }] of hilos.entries()) {
    const suya = bufer.findLast((escritura) => escritura.lugar === lugar);
    if (orden + 1 !== hilo && suya !== undefined) return { hilo: orden + 1, valor: suya.valor };
  }
  return null;
}

/** Si el bucle de una línea es de `exchange`, que escribe en cada vuelta aunque no salga. */
export const giraEscribiendo = (linea: Linea | undefined): boolean =>
  linea?.tipo === 'girar' && linea.dejando !== undefined;

/**
 * Los hilos que dan vueltas con ese lugar de la memoria. No cuenta quien saldría del bucle en cuanto le
 * tocara, ni quien tiene en su búfer una escritura del mismo lugar, porque lee esa.
 */
export function losQueGiran(algoritmo: Algoritmo, maquina: Maquina, lugar: string): Esperando {
  const giran = maquina.hilos.flatMap(({ bufer }, orden) => {
    const freno = frenoDe(algoritmo, maquina, orden + 1);
    const gira = freno?.tipo === 'girando' && freno.lecturas.some((lectura) => lectura.lugar === lugar);
    return gira && !bufer.some((escritura) => escritura.lugar === lugar) ? [orden + 1] : [];
  });
  const escribe = (hilo: number): boolean => giraEscribiendo(lineaDe(algoritmo, maquina, hilo));
  return { releen: giran.filter((hilo) => !escribe(hilo)), prueban: giran.filter(escribe) };
}

const NADIE: Esperando = { releen: [], prueban: [] };

/** Los que, aunque la memoria diga una cosa, leen otra porque la tienen en su propio búfer. */
function losQueLeenOtra(maquina: Maquina, lugar: string): readonly LecturaPropia[] {
  return maquina.hilos.flatMap((_, orden) => {
    const valor = ver(maquina, orden + 1, lugar);
    return valor === (maquina.memoria[lugar] ?? 0) ? [] : [{ hilo: orden + 1, valor }];
  });
}

const conHilo = (maquina: Maquina, hilo: number, cambios: Partial<Hilo>): Maquina => ({
  ...maquina,
  hilos: maquina.hilos.map((uno, orden) => (orden + 1 === hilo ? { ...uno, ...cambios } : uno)),
});

const conMemoria = (maquina: Maquina, lugar: string, valor: number): Maquina => ({
  ...maquina,
  memoria: { ...maquina.memoria, [lugar]: valor },
});

/** Si una línea tiene que esperar a que se vacíe el búfer: las indivisibles y las `seq_cst` que escriben. */
function vaciaElBufer(linea: Linea): boolean {
  switch (linea.tipo) {
    case 'leer':
    case 'dentro':
      return false;
    case 'escribir':
      return linea.orden === 'seq_cst';
    case 'girar':
      return giraEscribiendo(linea);
    case 'cambiar':
    case 'sumar':
    case 'comparar':
    case 'valla':
    case 'dormir':
    case 'avisar':
    case 'tomar':
    case 'soltar':
      return true;
  }
}

/** Por qué no puede avanzar un hilo, o `null` si puede. */
export function frenoDe(algoritmo: Algoritmo, maquina: Maquina, hilo: number): Freno | null {
  const suyo = maquina.hilos[hilo - 1];
  const linea = lineaDe(algoritmo, maquina, hilo);
  const cama = maquina.dormidos.find((uno) => uno.hilo === hilo);
  if (cama !== undefined) return { tipo: 'dormido', en: cama.en };
  if (suyo === undefined || linea === undefined) return { tipo: 'terminado' };
  if (vaciaElBufer(linea) && suyo.bufer.length > 0) return { tipo: 'bufer-lleno', quedan: suyo.bufer.length };
  if (linea.tipo === 'tomar') {
    const dueno = maquina.cerrojos[linea.cerrojo] ?? 0;
    return dueno === 0 ? null : { tipo: 'cerrojo-ocupado', cerrojo: linea.cerrojo, dueno };
  }
  if (linea.tipo !== 'girar' || salida(maquina, hilo, linea.hasta) !== null) return null;
  const lugares = new Set(linea.hasta.map(({ lugar }) => resolver(suyo.registros, lugar)));
  return {
    tipo: 'girando',
    lecturas: [...lugares].map((lugar) => ({ lugar, valor: ver(maquina, hilo, lugar) })),
  };
}

/** La lectura con la que un hilo sale de su bucle, o `null` si ninguna condición se cumple. */
function salida(maquina: Maquina, hilo: number, hasta: readonly Condicion[]): Escritura | null {
  const registros = maquina.hilos[hilo - 1]?.registros ?? {};
  for (const { lugar, es, a } of hasta) {
    const donde = resolver(registros, lugar);
    const valor = ver(maquina, hilo, donde);
    if (seCumple(valor, es, evaluar(registros, a))) return { lugar: donde, valor };
  }
  return null;
}

/** El hilo pasa a la línea siguiente, o vuelve atrás, y se cuenta si con eso entra o acaba. */
function pasar(algoritmo: Algoritmo, avance: Avance, hilo: number): Avance {
  const { maquina } = avance;
  const suyo = maquina.hilos[hilo - 1];
  const lineas = algoritmo.hilos[hilo - 1];
  const hecha = lineaDe(algoritmo, maquina, hilo);
  if (suyo === undefined || lineas === undefined || hecha === undefined) return avance;
  const { linea, registros } = suyo;
  const vuelta = hecha.vuelve !== undefined && cumple(registros, hecha.vuelve.si) ? hecha.vuelve.a : null;
  const siguiente = conHilo(maquina, hilo, { linea: saltar(lineas, vuelta ?? linea + 1, registros) });
  const nueva = lineaDe(algoritmo, siguiente, hilo);
  const sucesos: Suceso[] = [...avance.sucesos];
  if (nueva === undefined) sucesos.push({ tipo: 'termina', hilo });
  if (nueva?.tipo === 'dentro') {
    const otros = dentro(algoritmo, siguiente).filter((otro) => otro !== hilo);
    sucesos.push({ tipo: 'entra', hilo, con: otros, choca: otros.length > 0 && esDeUnoEnUno(algoritmo) });
  }
  return { maquina: siguiente, sucesos };
}

/** Lo que hace una línea, sin mover todavía al hilo. Se llama solo si nada lo frena. */
function ejecutar(
  algoritmo: Algoritmo,
  memoria: Memoria,
  maquina: Maquina,
  hilo: number,
  linea: Linea,
): Avance {
  const registros = maquina.hilos[hilo - 1]?.registros ?? {};
  const guardar = (donde: Maquina, registro: string, valor: number): Maquina =>
    conHilo(donde, hilo, { registros: { ...registros, [registro]: valor } });
  switch (linea.tipo) {
    case 'escribir': {
      const lugar = resolver(registros, linea.lugar);
      const valor = evaluar(registros, linea.valor);
      const antes = ver(maquina, hilo, lugar);
      if (memoria === 'x86' && linea.orden !== 'seq_cst') {
        const bufer = [...(maquina.hilos[hilo - 1]?.bufer ?? []), { lugar, valor }];
        const enElBufer = maquina.memoria[lugar] ?? 0;
        return {
          maquina: conHilo(maquina, hilo, { bufer }),
          sucesos: [{ tipo: 'escribe', hilo, lugar, valor, antes, enElBufer, ...NADIE }],
        };
      }
      const giran = losQueGiran(algoritmo, maquina, lugar);
      return {
        maquina: conMemoria(maquina, lugar, valor),
        sucesos: [{ tipo: 'escribe', hilo, lugar, valor, antes, enElBufer: null, ...giran }],
      };
    }
    case 'leer': {
      const lugar = resolver(registros, linea.lugar);
      const valor = ver(maquina, hilo, lugar);
      const deSuBufer = maquina.hilos[hilo - 1]?.bufer.some((una) => una.lugar === lugar) ?? false;
      return {
        maquina: guardar(maquina, linea.en, valor),
        sucesos: [
          {
            tipo: 'lee',
            hilo,
            lugar,
            valor,
            registro: linea.en,
            deSuBufer,
            sinLlegar: sinLlegar(maquina, hilo, lugar),
          },
        ],
      };
    }
    case 'girar': {
      const { lugar, valor } = salida(maquina, hilo, linea.hasta) ?? { lugar: '', valor: 0 };
      const { dejando = null, en } = linea;
      const leido = en === undefined ? maquina : guardar(maquina, en, valor);
      const suceso: Suceso = {
        tipo: 'sale-del-bucle',
        hilo,
        lugar,
        valor,
        deja: dejando,
        sinLlegar: sinLlegar(maquina, hilo, lugar),
        ...(dejando === null ? NADIE : losQueGiran(algoritmo, maquina, lugar)),
      };
      return { maquina: dejando === null ? leido : conMemoria(leido, lugar, dejando), sucesos: [suceso] };
    }
    case 'cambiar':
    case 'sumar':
    case 'comparar': {
      const lugar = resolver(registros, linea.lugar);
      const antes = maquina.memoria[lugar] ?? 0;
      const esperado = linea.tipo === 'comparar' ? linea.esperado : null;
      const despues = (() => {
        if (linea.tipo === 'sumar') return antes + linea.cuanto;
        if (linea.tipo === 'cambiar') return evaluar(registros, linea.valor);
        return antes === linea.esperado ? linea.nuevo : antes;
      })();
      const escribe = esperado === null || antes === esperado;
      const giran = escribe ? losQueGiran(algoritmo, maquina, lugar) : NADIE;
      return {
        maquina: guardar(conMemoria(maquina, lugar, despues), linea.en, antes),
        sucesos: [{ tipo: 'cambia', hilo, lugar, antes, despues, esperado, registro: linea.en, ...giran }],
      };
    }
    case 'valla':
      return { maquina, sucesos: [{ tipo: 'valla', hilo }] };
    case 'dentro':
      return { maquina, sucesos: [{ tipo: 'sale', hilo }] };
    case 'tomar':
      return {
        maquina: { ...maquina, cerrojos: { ...maquina.cerrojos, [linea.cerrojo]: hilo } },
        sucesos: [{ tipo: 'toma', hilo, cerrojo: linea.cerrojo, alDespertar: linea.alDespertar === true }],
      };
    case 'soltar':
      return {
        maquina: { ...maquina, cerrojos: { ...maquina.cerrojos, [linea.cerrojo]: 0 } },
        sucesos: [{ tipo: 'suelta', hilo, cerrojo: linea.cerrojo }],
      };
    case 'dormir': {
      const { en, si, suelta = null } = linea;
      const hay = maquina.memoria[en] ?? 0;
      if (si !== undefined && hay !== si) {
        return { maquina, sucesos: [{ tipo: 'no-duerme', hilo, en, esperado: si, hay }] };
      }
      return {
        maquina: {
          ...maquina,
          dormidos: [...maquina.dormidos, { hilo, en }],
          cerrojos: suelta === null ? maquina.cerrojos : { ...maquina.cerrojos, [suelta]: 0 },
        },
        sucesos: [{ tipo: 'duerme', hilo, en, porque: si ?? null, suelta }],
      };
    }
    case 'avisar': {
      const primero = maquina.dormidos.find(({ en }) => en === linea.en);
      return {
        maquina: { ...maquina, dormidos: maquina.dormidos.filter((uno) => uno !== primero) },
        sucesos: [{ tipo: 'avisa', hilo, en: linea.en, a: primero?.hilo ?? null }],
      };
    }
  }
}

/** Da un paso con un hilo, o dice qué lo frena. */
export function avanzar(
  algoritmo: Algoritmo,
  memoria: Memoria,
  maquina: Maquina,
  hilo: number,
): Avance | Freno {
  const freno = frenoDe(algoritmo, maquina, hilo);
  const linea = lineaDe(algoritmo, maquina, hilo);
  if (freno !== null || linea === undefined) return freno ?? { tipo: 'terminado' };
  return pasar(algoritmo, ejecutar(algoritmo, memoria, maquina, hilo, linea), hilo);
}

/** Lo más antiguo del búfer llega a la memoria; `null` si no hay nada. */
export function vaciar(algoritmo: Algoritmo, maquina: Maquina, hilo: number): Avance | null {
  const [primera, ...bufer] = maquina.hilos[hilo - 1]?.bufer ?? [];
  if (primera === undefined) return null;
  const { lugar, valor } = primera;
  const llegada = conMemoria(conHilo(maquina, hilo, { bufer }), lugar, valor);
  return {
    maquina: llegada,
    sucesos: [
      {
        tipo: 'llega',
        hilo,
        lugar,
        valor,
        antes: maquina.memoria[lugar] ?? 0,
        salvo: losQueLeenOtra(llegada, lugar),
        ...losQueGiran(algoritmo, maquina, lugar),
      },
    ],
  };
}

export const haAcabado = ({ hilos }: Algoritmo, { hilos: suyos, dormidos }: Maquina): boolean =>
  dormidos.length === 0 && suyos.every(({ linea }, orden) => linea > (hilos[orden]?.length ?? 0));

/** Los que pueden avanzar y los que tienen algo en el búfer. */
export function losQuePueden(
  algoritmo: Algoritmo,
  maquina: Maquina,
): { readonly avanzan: readonly number[]; readonly vacian: readonly number[] } {
  const numeros = maquina.hilos.map((_, orden) => orden + 1);
  return {
    avanzan: numeros.filter((hilo) => frenoDe(algoritmo, maquina, hilo) === null),
    vacian: numeros.filter((hilo) => (maquina.hilos[hilo - 1]?.bufer.length ?? 0) > 0),
  };
}

/** No queda nada que hacer y alguien no ha acabado. */
export function estaAtascada(algoritmo: Algoritmo, maquina: Maquina): boolean {
  if (haAcabado(algoritmo, maquina)) return false;
  const { avanzan, vacian } = losQuePueden(algoritmo, maquina);
  return avanzan.length === 0 && vacian.length === 0;
}
