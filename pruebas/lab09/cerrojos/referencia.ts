/**
 * Los mismos algoritmos que la mesa, escritos otra vez desde los artículos y sin nada en común con ella.
 *
 * Aquí los bucles dan vueltas de verdad y cada hilo vuelve a empezar al salir, las veces que quiera. La mesa
 * hace dos simplificaciones, contar solo la vuelta que sale y entrar una sola vez, y esto comprueba que no
 * cambian la respuesta: si pueden entrar dos y si puede llegar un momento en el que ya no entre nadie.
 */

/** Lo que un paso puede hacer con la memoria compartida. */
interface Vista {
  readonly leer: (lugar: string) => number;
  /** Con `fuerte`, no se queda en el búfer. */
  readonly escribir: (lugar: string, valor: number, fuerte?: boolean) => void;
  /** Lee y escribe sin que quepa nadie en medio. Devuelve lo que había. */
  readonly cambiar: (lugar: string, nuevo: (antes: number) => number) => number;
  readonly dormir: (lugar: string) => void;
  readonly despertar: (lugar: string) => void;
}

interface Paso {
  /** Hace algo y dice a qué paso se va. */
  readonly hacer: (memoria: Vista, propias: number[]) => number;
  /** No se hace hasta que el búfer del hilo está vacío. */
  readonly vacio?: true;
  readonly dentro?: true;
}

export interface Referencia {
  readonly hilos: readonly (readonly Paso[])[];
  readonly inicio: Readonly<Record<string, number>>;
  /** Vueltas que da cada hilo; sin ellas, todas las que quiera. */
  readonly vueltas?: number;
}

const DENTRO = (siguiente: number): Paso => ({ dentro: true, hacer: () => siguiente });
const lee = (hacer: Paso['hacer']): Paso => ({ hacer });
const atomica = (hacer: Paso['hacer']): Paso => ({ hacer, vacio: true });
const escribe = (lugar: string, valor: number, a: number, fuerte: boolean): Paso =>
  fuerte
    ? atomica((memoria) => (memoria.escribir(lugar, valor, true), a))
    : lee((memoria) => (memoria.escribir(lugar, valor), a));
const dos = (hilo: (yo: number, otro: number) => readonly Paso[]): Referencia['hilos'] => [
  hilo(1, 2),
  hilo(2, 1),
];

export const comprobar: Referencia = {
  inicio: { echado: 0 },
  hilos: dos(() => [
    lee((memoria) => (memoria.leer('echado') === 0 ? 1 : 0)),
    escribe('echado', 1, 2, true),
    DENTRO(3),
    escribe('echado', 0, 0, true),
  ]),
};

export const giratorio: Referencia = {
  inicio: { echado: 0 },
  hilos: [1, 2, 3].map(() => [
    atomica((memoria) => (memoria.cambiar('echado', () => 1) === 0 ? 1 : 0)),
    DENTRO(2),
    escribe('echado', 0, 0, false),
  ]),
};

export const banderas: Referencia = {
  inicio: { q1: 0, q2: 0 },
  hilos: dos((yo, otro) => [
    escribe(`q${yo}`, 1, 1, true),
    lee((memoria) => (memoria.leer(`q${otro}`) === 0 ? 2 : 1)),
    DENTRO(3),
    escribe(`q${yo}`, 0, 0, true),
  ]),
};

export const peterson = (fuerte: boolean): Referencia => ({
  inicio: { q1: 0, q2: 0, turno: 1 },
  hilos: dos((yo, otro) => [
    escribe(`q${yo}`, 1, 1, fuerte),
    escribe('turno', otro, 2, fuerte),
    lee((memoria) => (memoria.leer(`q${otro}`) === 1 ? 3 : 4)),
    lee((memoria) => (memoria.leer('turno') === otro ? 2 : 4)),
    DENTRO(5),
    escribe(`q${yo}`, 0, 0, fuerte),
  ]),
});

export const dekker = (fuerte: boolean): Referencia => ({
  inicio: { q1: 0, q2: 0, turno: 1 },
  hilos: dos((yo, otro) => [
    escribe(`q${yo}`, 1, 1, fuerte),
    lee((memoria) => (memoria.leer(`q${otro}`) === 1 ? 2 : 6)),
    lee((memoria) => (memoria.leer('turno') === otro ? 3 : 1)),
    escribe(`q${yo}`, 0, 4, fuerte),
    lee((memoria) => (memoria.leer('turno') === otro ? 4 : 5)),
    escribe(`q${yo}`, 1, 1, fuerte),
    DENTRO(7),
    escribe('turno', otro, 8, fuerte),
    escribe(`q${yo}`, 0, 0, fuerte),
  ]),
});

/** Los números crecen sin fin si nadie deja vacía la tienda, así que se da un número de vueltas. */
export const panaderia = (cuantos: number, vueltas: number): Referencia => {
  const todos = Array.from({ length: cuantos }, (_, orden) => orden + 1);
  return {
    inicio: Object.fromEntries(todos.flatMap((uno) => [[`e${uno}`, 0] as const, [`n${uno}`, 0] as const])),
    vueltas,
    hilos: todos.map((yo) => {
      const otros = todos.filter((uno) => uno !== yo);
      const leidos = otros.length;
      const primeraEspera = 3 + leidos;
      return [
        escribe(`e${yo}`, 1, 1, true),
        ...otros.map((otro, orden) =>
          lee((memoria, propias) => {
            propias[0] = Math.max(orden === 0 ? 0 : (propias[0] ?? 0), memoria.leer(`n${otro}`));
            return orden + 2;
          }),
        ),
        atomica((memoria, propias) => {
          propias[0] = (propias[0] ?? 0) + 1;
          memoria.escribir(`n${yo}`, propias[0], true);
          return leidos + 2;
        }),
        escribe(`e${yo}`, 0, primeraEspera, true),
        ...otros.flatMap((otro, orden) => {
          const aqui = primeraEspera + 2 * orden;
          return [
            lee((memoria) => (memoria.leer(`e${otro}`) === 0 ? aqui + 1 : aqui)),
            lee((memoria, propias) => {
              const suyo = memoria.leer(`n${otro}`);
              const mio = propias[0] ?? 0;
              const vaDelante = suyo !== 0 && (suyo < mio || (suyo === mio && otro < yo));
              return vaDelante ? aqui + 1 : aqui + 2;
            }),
          ];
        }),
        DENTRO(primeraEspera + 2 * leidos + 1),
        escribe(`n${yo}`, 0, 0, true),
      ];
    }),
  };
};

/** Con los números módulo 4, que con tres hilos bastan para no confundirse. */
export const conTurno: Referencia = {
  inicio: { siguiente: 0, atendiendo: 0 },
  hilos: [1, 2, 3].map(() => [
    atomica((memoria, propias) => {
      propias[0] = memoria.cambiar('siguiente', (antes) => (antes + 1) % 4);
      return 1;
    }),
    lee((memoria, propias) => (memoria.leer('atendiendo') === propias[0] ? 2 : 1)),
    DENTRO(3),
    lee((memoria, propias) => (memoria.escribir('atendiendo', ((propias[0] ?? 0) + 1) % 4), 0)),
  ]),
};

/** Figura 5 de Mellor-Crummey y Scott, con el 0 en el papel de `nil`. */
export const mcs = (cuantos: number): Referencia => {
  const todos = Array.from({ length: cuantos }, (_, orden) => orden + 1);
  return {
    inicio: {
      cola: 0,
      ...Object.fromEntries(todos.flatMap((uno) => [[`b${uno}`, 0] as const, [`s${uno}`, 0] as const])),
    },
    hilos: todos.map((yo) => [
      escribe(`s${yo}`, 0, 1, false),
      atomica((memoria, propias) => {
        propias[0] = memoria.cambiar('cola', () => yo);
        return propias[0] === 0 ? 5 : 2;
      }),
      escribe(`b${yo}`, 1, 3, false),
      lee((memoria, propias) => (memoria.escribir(`s${propias[0] ?? 0}`, yo), 4)),
      lee((memoria) => (memoria.leer(`b${yo}`) === 1 ? 4 : 5)),
      DENTRO(6),
      lee((memoria, propias) => {
        propias[0] = memoria.leer(`s${yo}`);
        return propias[0] === 0 ? 7 : 9;
      }),
      atomica((memoria) => (memoria.cambiar('cola', (antes) => (antes === yo ? 0 : antes)) === yo ? 0 : 8)),
      lee((memoria, propias) => {
        propias[0] = memoria.leer(`s${yo}`);
        return propias[0] === 0 ? 8 : 9;
      }),
      lee((memoria, propias) => (memoria.escribir(`b${propias[0] ?? 0}`, 0), 0)),
    ]),
  };
};

/** `mutex3` de Drepper. */
export const mutexConFutex = (cuantos: number): Referencia => ({
  inicio: { val: 0 },
  hilos: Array.from({ length: cuantos }, () => [
    atomica((memoria, propias) => {
      propias[0] = memoria.cambiar('val', (antes) => (antes === 0 ? 1 : antes));
      return propias[0] === 0 ? 4 : propias[0] === 2 ? 2 : 1;
    }),
    atomica((memoria) => (memoria.cambiar('val', () => 2) === 0 ? 4 : 2)),
    atomica((memoria) => {
      if (memoria.leer('val') === 2) memoria.dormir('val');
      return 3;
    }),
    atomica((memoria) => (memoria.cambiar('val', () => 2) === 0 ? 4 : 2)),
    DENTRO(5),
    atomica((memoria) => (memoria.cambiar('val', (antes) => antes - 1) === 1 ? 0 : 6)),
    escribe('val', 0, 7, false),
    atomica((memoria) => (memoria.despertar('val'), 0)),
  ]),
});

/** Coger un cerrojo es cambiarlo de 0 a 1 cuando está libre; mientras no lo esté, no hay paso que dar. */
const conCerrojos = (ordenes: readonly (readonly [string, string])[]): Referencia => ({
  inicio: Object.fromEntries(ordenes.flat().map((uno) => [uno, 0] as const)),
  hilos: ordenes.map(([primero, segundo]) => [
    atomica((memoria) => (memoria.cambiar(primero, () => 1) === 0 ? 1 : 0)),
    atomica((memoria) => (memoria.cambiar(segundo, () => 1) === 0 ? 2 : 1)),
    DENTRO(3),
    escribe(segundo, 0, 4, true),
    escribe(primero, 0, 0, true),
  ]),
});

/**
 * Uno espera en una variable de condición a que `listo` valga 1, y el otro lo pone y avisa. Cada uno lo hace una
 * vez, porque `listo` no vuelve a 0.
 */
export const esperarAviso = (avisaConCerrojo: boolean): Referencia => {
  const coger = (a: number, si: number): Paso =>
    atomica((memoria) => (memoria.cambiar('m', () => 1) === 0 ? a : si));
  const espera: readonly Paso[] = [
    coger(1, 0),
    lee((memoria) => (memoria.leer('listo') === 0 ? 2 : 4)),
    atomica((memoria) => {
      memoria.escribir('m', 0, true);
      memoria.dormir('cv');
      return 3;
    }),
    coger(1, 3),
    escribe('m', 0, 0, true),
  ];
  const avisa: readonly Paso[] = avisaConCerrojo
    ? [
        coger(1, 0),
        escribe('listo', 1, 2, false),
        atomica((memoria) => (memoria.despertar('cv'), 3)),
        escribe('m', 0, 0, true),
      ]
    : [escribe('listo', 1, 1, false), atomica((memoria) => (memoria.despertar('cv'), 0))];
  return { inicio: { m: 0, listo: 0 }, vueltas: 1, hilos: [espera, avisa] };
};

export const dosCerrojos = (mismoOrden: boolean): Referencia =>
  conCerrojos([['a', 'b'], mismoOrden ? ['a', 'b'] : ['b', 'a']]);

export const filosofos = (cuantos: number, ultimoAlReves: boolean): Referencia =>
  conCerrojos(
    Array.from({ length: cuantos }, (_, orden) => {
      const [suyo, otro] = [`t${orden}`, `t${(orden + 1) % cuantos}`];
      return ultimoAlReves && orden === cuantos - 1 ? [otro, suyo] : [suyo, otro];
    }),
  );

// --------------------------------------------------------------------------------------- Recorrer

interface Situacion {
  readonly pasos: number[];
  readonly propias: number[][];
  readonly memoria: Record<string, number>;
  readonly buferes: [string, number][][];
  readonly dormidos: [number, string][];
  readonly quedan: number[];
}

/**
 * Escrituras que caben en un búfer. Sin tope, en Dekker y en Peterson con `acq_rel` un hilo puede entrar y
 * salir sin vaciarlo nunca, y los estados no se acaban. El de un procesador también se llena, y entonces el
 * hilo espera a que salga la más antigua. En los demás algoritmos, a partir de dos no cambia nada.
 */
export const CABEN = 4;

/** Lo que pasa si un hilo da un paso, o `null` si no puede. */
function dar({ hilos }: Referencia, antes: Situacion, hilo: number, caben: number): Situacion | null {
  const paso = hilos[hilo]?.[antes.pasos[hilo] ?? 0];
  const bufer = antes.buferes[hilo] ?? [];
  const duerme = antes.dormidos.some(([quien]) => quien === hilo);
  if (paso === undefined || duerme || antes.quedan[hilo] === 0) return null;
  if (paso.vacio === true && bufer.length > 0) return null;
  const ahora = structuredClone(antes);
  const { memoria } = ahora;
  const destino = paso.hacer(
    {
      leer: (lugar) => bufer.findLast(([donde]) => donde === lugar)?.[1] ?? memoria[lugar] ?? 0,
      escribir: (lugar, valor, fuerte = false) => {
        if (caben > 0 && !fuerte) ahora.buferes[hilo]?.push([lugar, valor]);
        else memoria[lugar] = valor;
      },
      cambiar: (lugar, nuevo) => {
        const habia = memoria[lugar] ?? 0;
        memoria[lugar] = nuevo(habia);
        return habia;
      },
      dormir: (lugar) => ahora.dormidos.push([hilo, lugar]),
      despertar: (lugar) => {
        const cual = ahora.dormidos.findIndex(([, donde]) => donde === lugar);
        if (cual !== -1) ahora.dormidos.splice(cual, 1);
      },
    },
    ahora.propias[hilo] ?? [],
  );
  if ((ahora.buferes[hilo]?.length ?? 0) > caben) return null;
  ahora.pasos[hilo] = destino;
  if (destino === 0 && (antes.pasos[hilo] ?? 0) === (hilos[hilo]?.length ?? 0) - 1) {
    ahora.quedan[hilo] = (ahora.quedan[hilo] ?? 0) - 1;
  }
  return ahora;
}

export interface Respuesta {
  readonly estados: number;
  readonly entranDos: boolean;
  /** Se puede llegar a un momento desde el que ya no vuelve a entrar nadie, y alguien quería. */
  readonly seAtasca: boolean;
}

/** Recorre todos los estados. Con más de `maximo`, no contesta. Con `caben` a 0 no hay búferes. */
export function recorrer(algoritmo: Referencia, caben: number, maximo = 50_000): Respuesta | null {
  const { hilos, inicio, vueltas = -1 } = algoritmo;
  const primera: Situacion = {
    pasos: hilos.map(() => 0),
    propias: hilos.map(() => [0]),
    memoria: { ...inicio },
    buferes: hilos.map(() => []),
    dormidos: [],
    quedan: hilos.map(() => vueltas),
  };
  const normalizar = (una: Situacion): Situacion =>
    vueltas === -1 ? { ...una, quedan: hilos.map(() => -1) } : una;
  const indices = new Map([[JSON.stringify(primera), 0]]);
  const situaciones = [primera];
  const desde: number[][] = [[]];
  for (let actual = 0; actual < situaciones.length; actual += 1) {
    const antes = situaciones[actual] ?? primera;
    const llegadas = hilos.flatMap((_, hilo) => {
      const [primeraEscritura, ...resto] = antes.buferes[hilo] ?? [];
      const vaciada =
        primeraEscritura === undefined
          ? []
          : [
              {
                ...antes,
                memoria: { ...antes.memoria, [primeraEscritura[0]]: primeraEscritura[1] },
                buferes: antes.buferes.map((uno, orden) => (orden === hilo ? resto : uno)),
              },
            ];
      const avanzada = dar(algoritmo, antes, hilo, caben);
      return avanzada === null ? vaciada : [...vaciada, avanzada];
    });
    for (const llegada of llegadas.map(normalizar)) {
      const clave = JSON.stringify(llegada);
      const conocida = indices.get(clave);
      if (conocida !== undefined) {
        desde[conocida]?.push(actual);
        continue;
      }
      if (situaciones.length === maximo) return null;
      indices.set(clave, situaciones.length);
      situaciones.push(llegada);
      desde.push([actual]);
    }
  }
  const dentroDe = ({ pasos }: Situacion): number =>
    pasos.filter((paso, hilo) => hilos[hilo]?.[paso]?.dentro === true).length;
  // Hacia atrás desde los que tienen a alguien dentro, y desde los que ya no quieren nada.
  const vivas = situaciones.map((una) => dentroDe(una) > 0 || una.quedan.every((resto) => resto === 0));
  const pendientes = vivas.flatMap((viva, indice) => (viva ? [indice] : []));
  for (let indice = pendientes.pop(); indice !== undefined; indice = pendientes.pop()) {
    for (const anterior of desde[indice] ?? []) {
      if (vivas[anterior] === true) continue;
      vivas[anterior] = true;
      pendientes.push(anterior);
    }
  }
  return {
    estados: situaciones.length,
    entranDos: situaciones.some((una) => dentroDe(una) > 1),
    seAtasca: vivas.includes(false),
  };
}
