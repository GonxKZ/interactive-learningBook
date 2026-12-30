/** Las cuatro cifras de un archivo, dibujadas: cada una es un renglón y sus cuatro bits, cuatro cuadros. */

const cuadro = (bit: number): string => `M${String(bit % 4)} ${String(Math.floor(bit / 4))}h.86v.86h-.86z`;

/** Los cuadros llenos, contando desde arriba a la izquierda. */
function llenos(cifras: string): readonly number[] {
  const numero = Number.parseInt(cifras, 16);
  return Array.from({ length: 16 }, (_, bit) => bit).filter((bit) => (numero >> (15 - bit)) % 2 === 1);
}

/** Con `contra`, los cuadros que no son iguales en los dos van con la otra tinta. */
export function Huella({ cifras, contra }: { readonly cifras: string; readonly contra?: string }) {
  const suyos = llenos(cifras);
  const otros = contra === undefined ? suyos : llenos(contra);
  const comunes = suyos.filter((bit) => otros.includes(bit));
  const solos = suyos.filter((bit) => !otros.includes(bit));
  const huecos = otros.filter((bit) => !suyos.includes(bit));
  return (
    <svg className="compila-huella" viewBox="-0.07 -0.07 4 4" aria-hidden="true">
      <path d={comunes.map(cuadro).join('')} />
      {solos.length > 0 && <path data-solo d={solos.map(cuadro).join('')} />}
      {huecos.length > 0 && <path data-falta d={huecos.map(cuadro).join('')} />}
    </svg>
  );
}
