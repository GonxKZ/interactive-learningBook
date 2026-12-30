/** Un tipo como el conjunto de sus valores: cuántos son y, si son pocos, cuáles. */

export type Tipo =
  | { readonly clase: 'suelto'; readonly nombre: string }
  | { readonly clase: 'producto'; readonly nombre: 'pair' | 'tuple'; readonly partes: readonly Tipo[] }
  | { readonly clase: 'suma'; readonly partes: readonly Tipo[] }
  | { readonly clase: 'opcional'; readonly de: Tipo }
  | { readonly clase: 'funcion'; readonly de: Tipo; readonly a: Tipo };

/** Los que no están hechos de otros. Los que no tienen nada dentro tienen un solo valor. */
export const SUELTOS: Readonly<Record<string, readonly string[]>> = {
  bool: ['false', 'true'],
  Palo: ['oros', 'copas', 'espadas', 'bastos'],
  Fallo: ['sin_red', 'rechazada', 'tarda'],
  monostate: ['nada dentro'],
  Parada: ['parada'],
  Conectando: ['conectando'],
  Conectada: ['conectada'],
};

/** Los que tienen tantos que no se pueden enseñar. */
export const ENORMES: Readonly<Record<string, bigint>> = { char: 256n, short: 65_536n, int: 4_294_967_296n };

export function escribir(tipo: Tipo): string {
  switch (tipo.clase) {
    case 'suelto':
      return tipo.nombre;
    case 'producto':
      return `${tipo.nombre}<${tipo.partes.map(escribir).join(', ')}>`;
    case 'suma':
      return `variant<${tipo.partes.map(escribir).join(', ')}>`;
    case 'opcional':
      return `optional<${escribir(tipo.de)}>`;
    case 'funcion':
      return `function<${escribir(tipo.a)}(${escribir(tipo.de)})>`;
  }
}

export function cuantos(tipo: Tipo): bigint {
  switch (tipo.clase) {
    case 'suelto':
      return ENORMES[tipo.nombre] ?? BigInt(SUELTOS[tipo.nombre]?.length ?? 0);
    case 'producto':
      return tipo.partes.reduce((total, parte) => total * cuantos(parte), 1n);
    case 'suma':
      return tipo.partes.reduce((total, parte) => total + cuantos(parte), 0n);
    case 'opcional':
      return 1n + cuantos(tipo.de);
    case 'funcion':
      return cuantos(tipo.a) ** cuantos(tipo.de);
  }
}

/** El logaritmo de una suma, a partir de los de sus partes. */
function sumando(logaritmos: readonly number[]): number {
  const mayor = Math.max(...logaritmos);
  return Number.isFinite(mayor)
    ? mayor + Math.log10(logaritmos.reduce((suma, uno) => suma + 10 ** (uno - mayor), 0))
    : mayor;
}

/** El logaritmo de cuántos son. Con una función dentro de otra, el número entero no cabría en la memoria. */
export function logaritmo(tipo: Tipo): number {
  switch (tipo.clase) {
    case 'suelto':
      return Math.log10(Number(cuantos(tipo)));
    case 'producto':
      return tipo.partes.reduce((suma, parte) => suma + logaritmo(parte), 0);
    case 'suma':
      return sumando(tipo.partes.map(logaritmo));
    case 'opcional':
      return sumando([0, logaritmo(tipo.de)]);
    case 'funcion': {
      const salidas = logaritmo(tipo.a);
      // Si lo que da tiene un solo valor, hay una sola función, reciba lo que reciba.
      return salidas === 0 ? 0 : 10 ** logaritmo(tipo.de) * salidas;
    }
  }
}

/** Las cifras que tiene el número, sin llegar a calcularlo. */
export const cifrasDe = (tipo: Tipo): number => Math.floor(logaritmo(tipo)) + 1;

/** La cuenta que hay que echar cuando ya se sabe cuántos tiene cada parte: «4 · 2». */
export function cuenta(tipo: Tipo): string {
  const de = (parte: Tipo): string => enCifras(cuantos(parte));
  switch (tipo.clase) {
    case 'suelto':
      return de(tipo);
    case 'producto':
      return tipo.partes.map(de).join(' · ');
    case 'suma':
      return tipo.partes.map(de).join(' + ');
    case 'opcional':
      return `1 + ${de(tipo.de)}`;
    case 'funcion':
      return cuantos(tipo.de) <= 4n
        ? Array.from({ length: Number(cuantos(tipo.de)) }, () => de(tipo.a)).join(' · ')
        : `${de(tipo.a)} elevado a ${de(tipo.de)}`;
  }
}

/** Con un espacio fino cada tres cifras, si son más de cuatro. */
export function enCifras(numero: bigint): string {
  const cifras = numero.toString();
  return cifras.length <= 4 ? cifras : cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');
}

/** Todas las maneras de elegir una de cada lista. */
const elegirUnaDeCada = (listas: readonly (readonly string[])[]): readonly (readonly string[])[] =>
  listas.reduce<readonly (readonly string[])[]>(
    (hechas, lista) => hechas.flatMap((una) => lista.map((otra) => [...una, otra])),
    [[]],
  );

/** El `optional` que no lleva nada. Si lo que lleva es otro vacío, se dice, porque no es lo mismo. */
const VACIO = 'vacío';

/** Lo que lleva detrás el valor que ya dice en qué alternativa va. */
const SITIO = /, el \d+\.º/u;

/** El mismo valor en dos alternativas son dos valores, y se distinguen por el sitio. */
function conSuSitio(deCada: readonly (readonly string[])[]): readonly string[] {
  const enVarias = (uno: string): boolean => deCada.filter((suyos) => suyos.includes(uno)).length > 1;
  const escritos = (deDentro: (uno: string) => boolean): readonly string[] =>
    deCada.flatMap((suyos, i) => {
      const sitio = `el ${String(i + 1)}.º`;
      return suyos.map((uno) => {
        if (deDentro(uno)) return `«${uno}», ${sitio}`;
        return enVarias(uno) ? `${uno}, ${sitio}` : uno;
      });
    });
  const todos = escritos(() => false);
  // Si dentro hay otra suma, sus valores ya dicen «el 2.º», y puede coincidir con el de esta. Entonces van los dos.
  return new Set(todos).size === todos.length ? todos : escritos((uno) => SITIO.test(uno));
}

/** Los valores, uno a uno. Con los enormes, ninguno: se cuentan y no se enseñan. */
export function valores(tipo: Tipo): readonly string[] {
  switch (tipo.clase) {
    case 'suelto':
      return SUELTOS[tipo.nombre] ?? [];
    case 'producto':
      return elegirUnaDeCada(tipo.partes.map(valores)).map((uno) => `{${uno.join(', ')}}`);
    case 'suma':
      return conSuSitio(tipo.partes.map(valores));
    case 'opcional':
      return [VACIO, ...valores(tipo.de).map((uno) => (uno.includes(VACIO) ? `lleva «${uno}»` : uno))];
    case 'funcion': {
      const entradas = valores(tipo.de);
      return elegirUnaDeCada(entradas.map(() => valores(tipo.a))).map((salidas) =>
        entradas.map((entrada, i) => `${entrada} da ${salidas[i] ?? ''}`).join(', '),
      );
    }
  }
}

/** Los tipos que hay que contar, los de dentro antes. Los sueltos no, salvo que no haya otra cosa. */
export function porContar(tipo: Tipo): readonly Tipo[] {
  const partes = partesDe(tipo);
  return partes.length === 0 ? [] : [...partes.flatMap(porContar), tipo];
}

export function partesDe(tipo: Tipo): readonly Tipo[] {
  switch (tipo.clase) {
    case 'suelto':
      return [];
    case 'producto':
    case 'suma':
      return tipo.partes;
    case 'opcional':
      return [tipo.de];
    case 'funcion':
      return [tipo.de, tipo.a];
  }
}
