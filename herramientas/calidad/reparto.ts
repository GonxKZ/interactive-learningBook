/**
 * Reparte la mutación de un PR en varios trabajos de la CI. Cada archivo va entero a un trabajo, así que
 * el umbral por archivo se comprueba allí y no hay que juntar informes.
 */

export interface ArchivoConPeso {
  readonly ruta: string;
  readonly peso: number;
}

export interface Limites {
  readonly porParte: number;
  readonly maximo: number;
}

export function cuantasPartes(archivos: readonly ArchivoConPeso[], { porParte, maximo }: Limites): number {
  if (archivos.length === 0) return 0;
  const total = archivos.reduce((suma, { peso }) => suma + peso, 0);
  return Math.min(Math.max(1, Math.ceil(total / porParte)), maximo, archivos.length);
}

/**
 * Del más pesado al más ligero, cada archivo va a la parte que menos lleva. Un archivo sin peso cuenta
 * como uno: si no, todos irían a la misma parte y otras se quedarían vacías.
 */
export function repartir(
  archivos: readonly ArchivoConPeso[],
  partes: number,
): readonly (readonly string[])[] {
  const cubos = Array.from({ length: partes }, () => ({ rutas: new Array<string>(), carga: 0 }));
  const porPeso = [...archivos].sort((a, b) => b.peso - a.peso || (a.ruta < b.ruta ? -1 : 1));
  for (const { ruta, peso } of porPeso) {
    const [primero, ...demas] = cubos;
    if (primero === undefined) break;
    const menor = demas.reduce((mejor, cubo) => (cubo.carga < mejor.carga ? cubo : mejor), primero);
    menor.rutas.push(ruta);
    menor.carga += Math.max(1, peso);
  }
  return cubos.map(({ rutas }) => rutas);
}

export interface Parte {
  readonly parte: number;
  readonly de: number;
}

/** «2/5»: la segunda parte de cinco. */
export function leerParte(texto: string): Parte {
  const [, parte = '', de = ''] = /^([1-9]\d*)\/([1-9]\d*)$/u.exec(texto) ?? [];
  if (parte === '' || Number(parte) > Number(de)) {
    throw new Error(`«${texto}» no es una parte: se escribe 2/5, la segunda de cinco`);
  }
  return { parte: Number(parte), de: Number(de) };
}
