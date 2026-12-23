/** Ejecuta el programa sin mirar los tipos. Lo que no se puede hacer sale mal, y se dice qué era. */
import type { Nodo } from './programa.ts';

type Valor =
  | { readonly clase: 'simple'; readonly valor: number | boolean }
  | { readonly clase: 'pareja'; readonly uno: Valor; readonly otro: Valor }
  | { readonly clase: 'caja'; readonly numero: number }
  | { readonly clase: 'funcion'; readonly llamar: (dato: Valor) => Valor };

export type Resultado =
  | { readonly clase: 'bien'; readonly escribe: string }
  | { readonly clase: 'mal'; readonly motivo: string }
  | { readonly clase: 'no-acaba' };

class SaleMal extends Error {}
class NoAcaba extends Error {}

/** Un programa con cajas puede llamarse a sí mismo sin fin, aunque tenga tipo. */
const LLAMADAS_COMO_MUCHO = 400;

function escribirValor(valor: Valor): string {
  switch (valor.clase) {
    case 'simple':
      return String(valor.valor);
    case 'pareja':
      return `(${escribirValor(valor.uno)}, ${escribirValor(valor.otro)})`;
    case 'caja':
      return 'una caja';
    case 'funcion':
      return 'una función';
  }
}

export function ejecutar(arbol: Nodo): Resultado {
  const cajas: Valor[] = [];
  let llamadas = 0;

  const comoEntero = (valor: Valor): number => {
    if (valor.clase === 'simple' && typeof valor.valor === 'number') return valor.valor;
    throw new SaleMal(`se ha sumado ${escribirValor(valor)}, que no es un entero`);
  };
  const comoCaja = (valor: Valor): number => {
    if (valor.clase === 'caja') return valor.numero;
    throw new SaleMal(`se ha usado ${escribirValor(valor)} como si fuera una caja`);
  };
  const funcion = (llamar: (dato: Valor) => Valor): Valor => ({ clase: 'funcion', llamar });

  const deFabrica: Readonly<Record<string, Valor>> = {
    '+': funcion((uno) =>
      funcion((otro) => ({ clase: 'simple', valor: comoEntero(uno) + comoEntero(otro) })),
    ),
    ref: funcion((dentro) => ({ clase: 'caja', numero: cajas.push(dentro) - 1 })),
    '!': funcion((cual) => {
      const dentro = cajas[comoCaja(cual)];
      if (dentro === undefined) throw new SaleMal('la caja no existe');
      return dentro;
    }),
    ':=': funcion((cual) => {
      const numero = comoCaja(cual);
      return funcion((dentro) => {
        cajas[numero] = dentro;
        return dentro;
      });
    }),
  };

  const valorDe = (nodo: Nodo, entorno: Readonly<Record<string, Valor>>): Valor => {
    switch (nodo.clase) {
      case 'constante':
        return { clase: 'simple', valor: nodo.valor };
      case 'nombre': {
        const valor = entorno[nodo.cual];
        if (valor === undefined) throw new SaleMal(`nadie ha dicho qué es ${nodo.cual}`);
        return valor;
      }
      case 'funcion':
        return funcion((dato) => valorDe(nodo.cuerpo, { ...entorno, [nodo.parametro]: dato }));
      case 'llamada': {
        const quien = valorDe(nodo.funcion, entorno);
        const dato = valorDe(nodo.dato, entorno);
        if (quien.clase !== 'funcion')
          throw new SaleMal(`se ha llamado a ${escribirValor(quien)} como si fuera una función`);
        llamadas += 1;
        if (llamadas > LLAMADAS_COMO_MUCHO) throw new NoAcaba();
        return quien.llamar(dato);
      }
      case 'let':
        return valorDe(nodo.cuerpo, { ...entorno, [nodo.nombre]: valorDe(nodo.valor, entorno) });
      case 'pareja': {
        const uno = valorDe(nodo.uno, entorno);
        return { clase: 'pareja', uno, otro: valorDe(nodo.otro, entorno) };
      }
    }
  };

  try {
    return { clase: 'bien', escribe: escribirValor(valorDe(arbol, deFabrica)) };
  } catch (error) {
    if (error instanceof SaleMal) return { clase: 'mal', motivo: error.message };
    if (error instanceof NoAcaba) return { clase: 'no-acaba' };
    throw error;
  }
}
