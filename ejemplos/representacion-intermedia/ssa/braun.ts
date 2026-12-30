// La forma SSA con el método de Braun y otros, sin dominadores.
import { de, ordenar, predecesores } from './grafo.ts';
import { variablesDe, type Funcion, type Instruccion } from './ir.ts';

export function enSsaDeBraun(funcion: Funcion): Funcion {
  const alcanzables = ordenar(funcion.bloques);
  const bloques = funcion.bloques.filter((b) =>
    alcanzables.includes(b.nombre),
  );
  const llegan = predecesores(bloques);
  const llenos = new Set<string>();
  const cuantas = new Map<string, number>();
  const variables = variablesDe({ ...funcion, bloques });

  function nuevoNombre(variable: string): string {
    const cual = (cuantas.get(variable) ?? 0) + 1;
    cuantas.set(variable, cual);
    return `${variable}.${cual}`;
  }

  type Phi = Instruccion & { variable: string; bloque: string };
  const phis = new Map<string, Phi>();
  const aMedias: Phi[] = [];
  /** Por qué se cambia cada phi que se ha quitado. */
  const cambios = new Map<string, string>();
  function alFinal(nombre: string): string {
    const otro = cambios.get(nombre);
    return otro === undefined ? nombre : alFinal(otro);
  }

  // region: lee
  /** El último valor de cada variable en cada bloque. */
  const ultimo = new Map(
    bloques.map((b) => [b.nombre, new Map<string, string>()]),
  );

  function lee(variable: string, bloque: string): string {
    const suyo = de(ultimo, bloque).get(variable);
    if (suyo !== undefined) return alFinal(suyo);
    const desde = de(llegan, bloque);
    const [unico] = desde;
    if (unico === undefined) return 'indefinido';
    if (desde.length === 1 && llenos.has(unico)) {
      const valor = lee(variable, unico);
      de(ultimo, bloque).set(variable, valor);
      return valor;
    }
    // La phi se apunta antes de buscar, por si se vuelve aquí.
    const phi = abre(variable, bloque);
    de(ultimo, bloque).set(variable, phi.destino ?? '');
    if (!desde.every((p) => llenos.has(p))) {
      aMedias.push(phi);
      return phi.destino ?? '';
    }
    const valor = completa(phi);
    de(ultimo, bloque).set(variable, valor);
    return valor;
  }
  // endregion

  function abre(variable: string, bloque: string): Phi {
    const phi: Phi = {
      destino: nuevoNombre(variable),
      operacion: 'phi',
      operandos: [],
      vienen: de(llegan, bloque),
      variable,
      bloque,
    };
    phis.set(phi.destino ?? '', phi);
    return phi;
  }

  // region: completa
  function completa(phi: Phi): string {
    phi.operandos = phi.vienen.map((p) => lee(phi.variable, p));
    return quitaSiSobra(phi);
  }
  // endregion

  // region: sobra
  function quitaSiSobra(phi: Phi): string {
    const ella = phi.destino ?? '';
    const otros = new Set(phi.operandos.map(alFinal));
    otros.delete(ella);
    if (otros.size > 1) return ella;
    const [unico = 'indefinido'] = otros;
    const laLeen = [...phis.values()].filter((otra) =>
      otra.operandos.map(alFinal).includes(ella),
    );
    cambios.set(ella, unico);
    phis.delete(ella);
    // Sin ella, puede que ahora sobre alguna de las que la leían.
    for (const otra of laLeen)
      if (phis.has(otra.destino ?? '')) quitaSiSobra(otra);
    return alFinal(unico);
  }
  // endregion

  const parametros = funcion.parametros.map((parametro) => {
    const nombre = nuevoNombre(parametro);
    ultimo.get(bloques[0]?.nombre ?? '')?.set(parametro, nombre);
    return nombre;
  });

  // region: recorre
  const traducidos = bloques.map((bloque) => {
    const { nombre } = bloque;
    const cambia = (operando: string): string =>
      variables.has(operando) ? lee(operando, nombre) : operando;
    const instrucciones = bloque.instrucciones.map((i) => {
      const operandos = i.operandos.map(cambia);
      if (i.destino === null || !variables.has(i.destino))
        return { ...i, operandos };
      const destino = nuevoNombre(i.destino);
      de(ultimo, nombre).set(i.destino, destino);
      return { ...i, operandos, destino };
    });
    const final = { ...bloque.final };
    if (final.clase === 'si') final.condicion = cambia(final.condicion);
    if (final.clase === 'devuelve') final.valor = cambia(final.valor);
    llenos.add(nombre);
    // Las phi que esperaban a este bloque ya se pueden completar.
    for (const phi of [...aMedias]) {
      if (!phi.vienen.every((p) => llenos.has(p))) continue;
      aMedias.splice(aMedias.indexOf(phi), 1);
      completa(phi);
    }
    return { nombre, instrucciones, final };
  });
  // endregion

  const acabados = traducidos.map(({ nombre, instrucciones, final }) => {
    const suyas = [...phis.values()].filter((p) => p.bloque === nombre);
    if (final.clase === 'si') final.condicion = alFinal(final.condicion);
    if (final.clase === 'devuelve') final.valor = alFinal(final.valor);
    return {
      nombre,
      final,
      instrucciones: [...suyas, ...instrucciones].map((i) => ({
        ...i,
        operandos: i.operandos.map(alFinal),
      })),
    };
  });
  return { ...funcion, parametros, bloques: acabados };
}
