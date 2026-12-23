/** Lo que nombra la dirección detrás de `#`, o vacío. Si está mal escrita, como `#100%`, se deja tal cual. */
export function anclaDe(hash: string): string {
  const escrita = hash.replace(/^#/u, '');
  try {
    return decodeURIComponent(escrita);
  } catch {
    return escrita;
  }
}
