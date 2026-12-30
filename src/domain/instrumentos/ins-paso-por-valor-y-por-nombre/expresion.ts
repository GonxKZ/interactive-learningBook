/** Las expresiones que se pueden pasar como argumento, y las que hay en los procedimientos. */
import { citarCodigo } from '#dominio/texto/marcado.ts';

export type Signo = '+' | '-' | '×' | '/';

export type Expresion =
  | { readonly tipo: 'numero'; readonly valor: number }
  | { readonly tipo: 'variable'; readonly nombre: string }
  | { readonly tipo: 'elemento'; readonly de: string; readonly indice: Expresion }
  | { readonly tipo: 'opera'; readonly signo: Signo; readonly a: Expresion; readonly b: Expresion }
  /** Lo que ha quedado en el sitio de un parámetro pasado por nombre. */
  | { readonly tipo: 'argumento'; readonly parametro: string; readonly expresion: Expresion };

export interface NoSeLee {
  readonly tipo: 'no-se-lee';
  readonly porque: string;
}

/** Un trozo del texto. `parametro` dice de qué argumento ha salido, si ha salido de alguno. */
export interface Trozo {
  readonly texto: string;
  readonly parametro: string | null;
}

export const numero = (valor: number): Expresion => ({ tipo: 'numero', valor });
export const variable = (nombre: string): Expresion => ({ tipo: 'variable', nombre });
export const opera = (a: Expresion, signo: Signo, b: Expresion): Expresion => ({
  tipo: 'opera',
  signo,
  a,
  b,
});

/** Las letras, las cifras, los corchetes, los paréntesis y las cuatro operaciones. Todo lo demás se quita. */
export const limpiar = (texto: string): string =>
  texto
    .toLowerCase()
    .replaceAll('*', '×')
    .replaceAll(',', '.')
    .replaceAll(/[^a-z0-9.[\]()+\-×/ ]/gu, ' ')
    .replaceAll(/\s+/gu, ' ')
    .trim();

const HONDO = 20;

export interface Nombres {
  readonly variables: readonly string[];
  readonly arrays: readonly string[];
}

/** Lee un argumento. Solo valen los nombres que tiene quien llama. */
export function leer(texto: string, { variables, arrays }: Nombres): Expresion | NoSeLee {
  const fichas = limpiar(texto).match(/[a-z][a-z0-9]*|\d+(?:\.\d+)?|[^ ]/gu) ?? [];
  const fallos: NoSeLee[] = [];
  let lugar = 0;
  const falla = (porque: string): Expresion => {
    fallos.push({ tipo: 'no-se-lee', porque });
    lugar = fichas.length;
    return numero(0);
  };
  const cierra = (con: string): void => {
    if (fichas[lugar] === con) lugar += 1;
    else falla(`Falta un \`${con}\``);
  };

  const suelta = (nivel: number): Expresion => {
    const ficha = fichas[lugar];
    lugar += 1;
    if (ficha === undefined) return falla('Se acaba el texto y falta algo');
    if (nivel > HONDO) return falla('Hay demasiados paréntesis unos dentro de otros');
    if (ficha === '(') {
      const dentro = suma(nivel + 1);
      cierra(')');
      return dentro;
    }
    if (/^\d/u.test(ficha)) return numero(Number(ficha));
    if (arrays.includes(ficha)) {
      if (fichas[lugar] !== '[')
        return falla(`\`${ficha}\` es un array, y hay que decir qué elemento, como en \`${ficha}[1]\``);
      lugar += 1;
      const indice = suma(nivel + 1);
      cierra(']');
      return { tipo: 'elemento', de: ficha, indice };
    }
    if (variables.includes(ficha)) return variable(ficha);
    return /^[a-z]/u.test(ficha)
      ? falla(`Quien llama no tiene ninguna variable que se llame \`${ficha}\``)
      : falla(`${citarCodigo(ficha)} no puede ir ahí`);
  };
  const seguidas = (una: (nivel: number) => Expresion, signos: readonly Signo[]) => (nivel: number) => {
    let resultado = una(nivel);
    for (;;) {
      const signo = signos.find((cual) => cual === fichas[lugar]);
      if (signo === undefined) return resultado;
      lugar += 1;
      resultado = opera(resultado, signo, una(nivel));
    }
  };
  const producto = seguidas(suelta, ['×', '/']);
  const suma: (nivel: number) => Expresion = seguidas(producto, ['+', '-']);

  const leida = suma(0);
  if (fallos.length === 0 && lugar < fichas.length)
    falla(`Sobra algo a partir de ${citarCodigo(fichas[lugar] ?? '')}`);
  return fallos[0] ?? leida;
}

export const seLee = (leida: Expresion | NoSeLee): leida is Expresion => leida.tipo !== 'no-se-lee';

const NIVEL = { '+': 1, '-': 1, '×': 2, '/': 2 } as const;

const nivelDe = (e: Expresion): number => (e.tipo === 'opera' ? NIVEL[e.signo] : 3);

/** Un argumento con operaciones se mete entre paréntesis, como manda el informe. */
export function trozos(e: Expresion, minimo = 0): readonly Trozo[] {
  const suelto = (texto: string): Trozo => ({ texto, parametro: null });
  switch (e.tipo) {
    case 'numero':
      return [suelto(String(e.valor))];
    case 'variable':
      return [suelto(e.nombre)];
    case 'elemento':
      return [suelto(`${e.de}[`), ...trozos(e.indice), suelto(']')];
    case 'opera': {
      const nivel = NIVEL[e.signo];
      const dentro = [...trozos(e.a, nivel), suelto(` ${e.signo} `), ...trozos(e.b, nivel + 1)];
      return nivel < minimo ? [suelto('('), ...dentro, suelto(')')] : dentro;
    }
    case 'argumento': {
      const texto = escribir(e.expresion);
      return [
        { texto: nivelDe(e.expresion) < 3 && minimo > 0 ? `(${texto})` : texto, parametro: e.parametro },
      ];
    }
  }
}

export const escribir = (e: Expresion): string =>
  trozos(e)
    .map(({ texto }) => texto)
    .join('');

/** Los nombres que salen en una expresión. */
export function nombresDe(e: Expresion): readonly string[] {
  switch (e.tipo) {
    case 'numero':
      return [];
    case 'variable':
      return [e.nombre];
    case 'elemento':
      return [e.de, ...nombresDe(e.indice)];
    case 'opera':
      return [...nombresDe(e.a), ...nombresDe(e.b)];
    case 'argumento':
      return nombresDe(e.expresion);
  }
}

/** Las variables y los elementos que hay que leer para calcularla. Los que solo dicen qué elemento es, no. */
export function sueltasDe(e: Expresion): readonly Expresion[] {
  switch (e.tipo) {
    case 'numero':
      return [];
    case 'variable':
    case 'elemento':
      return [e];
    case 'opera':
      return [...sueltasDe(e.a), ...sueltasDe(e.b)];
    case 'argumento':
      return sueltasDe(e.expresion);
  }
}
