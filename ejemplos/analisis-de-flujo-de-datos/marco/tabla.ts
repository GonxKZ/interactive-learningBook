export function tabla(filas: string[][]): void {
  const anchos = (filas[0] ?? []).map((_, columna) =>
    Math.max(...filas.map((fila) => (fila[columna] ?? '').length)),
  );
  for (const fila of filas) {
    const casillas = fila.map((c, i) => c.padEnd(anchos[i] ?? 0));
    console.log(casillas.join('  ').trimEnd());
  }
}
