/** splitmix64: pocas líneas, fácil de copiar a otro lenguaje y con buena mezcla para muestrear. */
const M64 = (1n << 64n) - 1n;

export function crearSorteo(semilla: bigint): () => bigint {
  let estado = semilla & M64;
  return () => {
    estado = (estado + 0x9e37_79b9_7f4a_7c15n) & M64;
    let z = estado;
    z = ((z ^ (z >> 30n)) * 0xbf58_476d_1ce4_e5b9n) & M64;
    z = ((z ^ (z >> 27n)) * 0x94d0_49bb_1331_11ebn) & M64;
    return z ^ (z >> 31n);
  };
}
