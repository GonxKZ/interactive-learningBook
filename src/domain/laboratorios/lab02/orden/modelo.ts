/**
 * La máquina abstracta: qué puede pasar en cada momento y qué cambia al pasar.
 *
 * Son las reglas de x86-TSO de Sewell y otros (2010, §3.1) con una simplificación. En las suyas, una
 * instrucción con `lock` puede empezar con el búfer lleno, para a los demás núcleos y lo vacía antes de
 * acabar. Aquí no empieza hasta que está vacío. Como los demás están parados mientras tanto, nadie puede notar
 * la diferencia: `pruebas/lab02/orden/reglas.propiedades.ts` compara los finales de las dos maneras.
 */
import type {
  Configuracion,
  Escritura,
  Instruccion,
  Lectura,
  Maquina,
  Movimiento,
  Nucleo,
  Valores,
} from './tipos.ts';

export type Hecho =
  /** Una escritura que se queda en el búfer o, si no hay, llega a la memoria en el acto. */
  | { readonly tipo: 'escribe'; readonly escritura: Escritura; readonly espera: boolean }
  | { readonly tipo: 'lee'; readonly registro: string; readonly lectura: Lectura }
  | { readonly tipo: 'pasa-la-barrera' }
  | {
      readonly tipo: 'intercambia';
      readonly escritura: Escritura;
      readonly registro: string | null;
      readonly habia: Lectura;
    }
  /** La escritura más antigua sale del búfer. */
  | { readonly tipo: 'sale'; readonly escritura: Escritura; readonly quedan: number };

export type Impedimento =
  | { readonly tipo: 'no-hay-nucleo' }
  | { readonly tipo: 'ha-terminado' }
  | { readonly tipo: 'espera-al-bufer'; readonly instruccion: Instruccion }
  | { readonly tipo: 'bufer-vacio' }
  | { readonly tipo: 'sin-buferes' };

export type Resultado =
  | { readonly ok: true; readonly maquina: Maquina; readonly hecho: Hecho }
  | { readonly ok: false; readonly impedimento: Impedimento };

const registroDe = (instruccion: Instruccion): string | null =>
  instruccion.tipo === 'leer' || instruccion.tipo === 'intercambiar' ? instruccion.registro : null;

/** Los registros que usa un programa, por orden de aparición. */
export const registrosDe = (programa: readonly Instruccion[]): readonly string[] => [
  ...new Set(programa.map(registroDe).filter((registro) => registro !== null)),
];

export const crearMaquina = ({ programas, variables }: Configuracion): Maquina => ({
  nucleos: programas.map((programa) => ({
    hechas: 0,
    bufer: [],
    registros: registrosDe(programa).map(() => null),
  })),
  visibles: variables.map(() => null),
});

/** Las que no se ejecutan hasta que el búfer está vacío. */
export const esperaAlBufer = ({ tipo }: Instruccion): boolean =>
  tipo === 'barrera' || tipo === 'intercambiar';

export const instruccionSiguiente = (
  { programas }: Configuracion,
  { nucleos }: Maquina,
  nucleo: number,
): Instruccion | null => programas[nucleo]?.[nucleos[nucleo]?.hechas ?? 0] ?? null;

/** Todo lo que puede pasar ahora, núcleo por núcleo. */
export function movimientosPosibles(configuracion: Configuracion, maquina: Maquina): readonly Movimiento[] {
  return maquina.nucleos.flatMap(({ bufer }, nucleo): readonly Movimiento[] => {
    const instruccion = instruccionSiguiente(configuracion, maquina, nucleo);
    const parado = instruccion === null || (bufer.length > 0 && esperaAlBufer(instruccion));
    return [
      ...(parado ? [] : [{ tipo: 'ejecutar' as const, nucleo }]),
      ...(bufer.length === 0 ? [] : [{ tipo: 'vaciar' as const, nucleo }]),
    ];
  });
}

const cambiarNucleo = (maquina: Maquina, cual: number, cambios: Partial<Nucleo>): Maquina => ({
  ...maquina,
  nucleos: maquina.nucleos.map((nucleo, indice) => (indice === cual ? { ...nucleo, ...cambios } : nucleo)),
});

/** Una escritura llega a la memoria, y desde ese momento la ve todo el que no tenga otra suya esperando. */
const publicar = (maquina: Maquina, escritura: Escritura): Maquina => ({
  ...maquina,
  visibles: maquina.visibles.map((antes, variable) => (variable === escritura.variable ? escritura : antes)),
});

const leerDe = (de: Lectura['de'], variable: number, escritura: Escritura | null): Lectura => ({
  valor: escritura?.valor ?? 0,
  variable,
  de,
  escritura,
});

/** Lo que ve un núcleo en una variable: su última escritura en espera o, si no hay ninguna, la memoria. */
export function loQueVe({ nucleos, visibles }: Maquina, nucleo: number, variable: number): Lectura {
  const suya = nucleos[nucleo]?.bufer.findLast((escritura) => escritura.variable === variable);
  return suya === undefined
    ? leerDe('memoria', variable, visibles[variable] ?? null)
    : leerDe('bufer', variable, suya);
}

/** Los núcleos que no ven una escritura que ya ha salido, porque leen antes otra suya que sigue esperando. */
export const quienesNoLaVen = (maquina: Maquina, { variable }: Escritura): readonly number[] =>
  maquina.nucleos.flatMap((_, nucleo) => (loQueVe(maquina, nucleo, variable).de === 'bufer' ? [nucleo] : []));

function vaciar({ modelo }: Configuracion, maquina: Maquina, cual: number, { bufer }: Nucleo): Resultado {
  if (modelo === 'sc') return { ok: false, impedimento: { tipo: 'sin-buferes' } };
  const [escritura, ...quedan] = bufer;
  if (escritura === undefined) return { ok: false, impedimento: { tipo: 'bufer-vacio' } };
  return {
    ok: true,
    maquina: publicar(cambiarNucleo(maquina, cual, { bufer: quedan }), escritura),
    hecho: { tipo: 'sale', escritura, quedan: quedan.length },
  };
}

export function mover(
  configuracion: Configuracion,
  maquina: Maquina,
  { tipo, nucleo: cual }: Movimiento,
): Resultado {
  const [nucleo, programa] = [maquina.nucleos[cual], configuracion.programas[cual]];
  if (nucleo === undefined || programa === undefined) {
    return { ok: false, impedimento: { tipo: 'no-hay-nucleo' } };
  }
  if (tipo === 'vaciar') return vaciar(configuracion, maquina, cual, nucleo);

  const { hechas, bufer, registros } = nucleo;
  const instruccion = programa[hechas];
  if (instruccion === undefined) return { ok: false, impedimento: { tipo: 'ha-terminado' } };
  if (bufer.length > 0 && esperaAlBufer(instruccion)) {
    return { ok: false, impedimento: { tipo: 'espera-al-bufer', instruccion } };
  }
  const nombres = registrosDe(programa);
  const guardar = (registro: string | null, lectura: Lectura): Partial<Nucleo> => ({
    registros: registros.map((antes, indice) => (nombres[indice] === registro ? lectura : antes)),
  });
  const avanzar = (cambios: Partial<Nucleo>): Maquina =>
    cambiarNucleo(maquina, cual, { hechas: hechas + 1, ...cambios });

  switch (instruccion.tipo) {
    case 'barrera':
      return { ok: true, maquina: avanzar({}), hecho: { tipo: 'pasa-la-barrera' } };
    case 'leer': {
      const { variable, registro } = instruccion;
      const lectura = loQueVe(maquina, cual, variable);
      return {
        ok: true,
        maquina: avanzar(guardar(registro, lectura)),
        hecho: { tipo: 'lee', registro, lectura },
      };
    }
    case 'escribir': {
      const { variable, valor } = instruccion;
      const escritura = { nucleo: cual, instruccion: hechas, variable, valor };
      const espera = configuracion.modelo === 'tso';
      return {
        ok: true,
        maquina: espera ? avanzar({ bufer: [...bufer, escritura] }) : publicar(avanzar({}), escritura),
        hecho: { tipo: 'escribe', escritura, espera },
      };
    }
    case 'intercambiar': {
      const { variable, valor, registro } = instruccion;
      const escritura = { nucleo: cual, instruccion: hechas, variable, valor };
      const habia = loQueVe(maquina, cual, variable);
      return {
        ok: true,
        maquina: publicar(avanzar(guardar(registro, habia)), escritura),
        hecho: { tipo: 'intercambia', escritura, registro, habia },
      };
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// Los finales

/** Una de las cosas que se miran al acabar: un registro o lo que queda en una variable. */
export interface Columna {
  readonly nombre: string;
  /** Los valores que se podrían imaginar: los que alguien escribe en esa variable y, si es una lectura, el 0. */
  readonly valores: readonly number[];
}

const queEscribe = (instruccion: Instruccion, variable: number): readonly number[] =>
  (instruccion.tipo === 'escribir' || instruccion.tipo === 'intercambiar') &&
  instruccion.variable === variable
    ? [instruccion.valor]
    : [];

export function columnasDe({ programas, variables, alFinal }: Configuracion): readonly Columna[] {
  const valoresDe = (variable: number, principio: readonly number[]): readonly number[] => {
    const escritos = programas.flat().flatMap((instruccion) => queEscribe(instruccion, variable));
    return [...new Set([...principio, ...escritos])].sort((a, b) => a - b);
  };
  const registros = programas.flatMap((programa) =>
    registrosDe(programa).map((nombre): Columna => {
      const leidas = programa.flatMap((instruccion) =>
        registroDe(instruccion) === nombre && 'variable' in instruccion ? [instruccion.variable] : [],
      );
      const valores = new Set(leidas.flatMap((variable) => valoresDe(variable, [0])));
      return { nombre, valores: [...valores].sort((a, b) => a - b) };
    }),
  );
  const enMemoria = alFinal.map((variable): Columna => {
    const escritos = valoresDe(variable, []);
    return { nombre: variables[variable] ?? '?', valores: escritos.length === 0 ? [0] : escritos };
  });
  return [...registros, ...enMemoria];
}

/** Cuántas combinaciones de valores se podrían imaginar, sin hacer la lista. */
export const cuantosImaginables = (configuracion: Configuracion): number =>
  columnasDe(configuracion).reduce((total, { valores }) => total * valores.length, 1);

/** Con qué valores ha acabado; `null` si todavía puede pasar algo. */
export function finalDe(configuracion: Configuracion, maquina: Maquina): Valores | null {
  if (movimientosPosibles(configuracion, maquina).length > 0) return null;
  return [
    ...maquina.nucleos.flatMap(({ registros }) => registros.map((lectura) => lectura?.valor ?? 0)),
    ...configuracion.alFinal.map((variable) => maquina.visibles[variable]?.valor ?? 0),
  ];
}

export const mismoFinal = (uno: Valores, otro: Valores): boolean => uno.join() === otro.join();

/** Todas las combinaciones de valores que se podrían imaginar, salgan o no. */
export const finalesImaginables = (configuracion: Configuracion): readonly Valores[] =>
  columnasDe(configuracion).reduce<readonly Valores[]>(
    (principios, { valores }) =>
      principios.flatMap((principio) => valores.map((valor) => [...principio, valor])),
    [[]],
  );

const yaBuscados = new WeakMap<Configuracion, readonly Valores[]>();

/** Los finales a los que se llega de alguna manera, probando todos los órdenes. */
export function finalesAlcanzables(configuracion: Configuracion): readonly Valores[] {
  const conocidos = yaBuscados.get(configuracion);
  if (conocidos !== undefined) return conocidos;
  const inicio = crearMaquina(configuracion);
  const vistas = new Set([JSON.stringify(inicio)]);
  const pendientes = [inicio];
  const finales = new Map<string, Valores>();
  for (let maquina = pendientes.pop(); maquina !== undefined; maquina = pendientes.pop()) {
    const final = finalDe(configuracion, maquina);
    if (final !== null) finales.set(final.join(), final);
    for (const movimiento of movimientosPosibles(configuracion, maquina)) {
      const resultado = mover(configuracion, maquina, movimiento);
      if (!resultado.ok) continue;
      const clave = JSON.stringify(resultado.maquina);
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      pendientes.push(resultado.maquina);
    }
  }
  const orden = finalesImaginables(configuracion).map((final) => final.join());
  const alcanzables = [...finales.values()].sort((a, b) => orden.indexOf(a.join()) - orden.indexOf(b.join()));
  yaBuscados.set(configuracion, alcanzables);
  return alcanzables;
}
