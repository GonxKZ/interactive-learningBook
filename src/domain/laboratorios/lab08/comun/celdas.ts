/**
 * Las casillas de una zona de memoria, guardadas como datos planos.
 *
 * Una zona puede tener miles de casillas y una escena solo escribe unas pocas. Por eso se guardan solo
 * las escritas; las demás conservan su contenido inicial, que se calcula cuando alguien lo lee: ceros,
 * un valor fijo o la basura que dejó otro programa.
 */

/** Las casillas escritas, por su índice. */
export type Escritas = Readonly<Record<string, number>>;

export type ContenidoInicial =
  | { readonly tipo: 'ceros' }
  | { readonly tipo: 'valor'; readonly valor: number }
  /**
   * Memoria que nadie ha limpiado: valores entre 0 y `maximo` sin incluirlo, fijos para cada semilla.
   * Dependen del byte en que empieza la casilla, `desplazamiento + indice · zancada`, para que la misma
   * memoria dé la misma basura se mire como se mire.
   */
  | {
      readonly tipo: 'basura';
      readonly semilla: number;
      readonly maximo: number;
      readonly desplazamiento: number;
      readonly zancada: number;
    };

/**
 * Mezcla de 32 bits de Chris Wellons («lowbias32»): cambia la mitad de los bits de la salida al cambiar
 * uno de la entrada. El programa en C++ del contraste usa la misma, para llenar su memoria igual.
 */
export function mezclar(entrada: number): number {
  let x = entrada >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7f_eb_35_2d);
  x = Math.imul(x ^ (x >>> 15), 0x84_6c_a6_8b);
  return (x ^ (x >>> 16)) >>> 0;
}

/** Lo que hay en la casilla `indice` de una memoria sin limpiar, entre 0 y `maximo` sin incluirlo. */
export function basura(semilla: number, indice: number, maximo: number): number {
  return (mezclar(mezclar(semilla) ^ indice) >>> 0) % maximo;
}

function inicial(contenido: ContenidoInicial, indice: number): number {
  switch (contenido.tipo) {
    case 'ceros':
      return 0;
    case 'valor':
      return contenido.valor;
    case 'basura':
      return basura(
        contenido.semilla,
        contenido.desplazamiento + indice * contenido.zancada,
        contenido.maximo,
      );
  }
}

export function leerCasilla(escritas: Escritas, indice: number, contenido: ContenidoInicial): number {
  return escritas[indice] ?? inicial(contenido, indice);
}

export function escribirCasilla(escritas: Escritas, indice: number, valor: number): Escritas {
  return { ...escritas, [indice]: valor };
}
