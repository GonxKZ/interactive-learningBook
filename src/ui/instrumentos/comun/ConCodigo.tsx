/** Una frase del motor con lo que va entre acentos graves puesto en letra de código. */
export const ConCodigo = ({ children }: { readonly children: string }) =>
  children.split('`').map((trozo, lugar) => (lugar % 2 === 1 ? <code key={lugar}>{trozo}</code> : trozo));
