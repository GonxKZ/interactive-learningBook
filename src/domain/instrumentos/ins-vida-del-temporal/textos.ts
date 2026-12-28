/** Lo que se lee en cada momento. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Edicion, Forma, Momento, Suceso } from './estado.ts';

export const EDICIONES: Readonly<Record<Edicion, string>> = { cpp20: 'C++20', cpp23: 'C++23' };

/** Las tres líneas del programa. En la primera pasan tres cosas. */
export type Linea = 'declarar' | 'mirar' | 'cerrar';
export const lineaDe = (momento: Momento): Linea =>
  momento === 'mirar' || momento === 'cerrar' ? momento : 'declarar';
export const idDeLinea = (linea: Linea): IdPieza => `programa/${linea}`;

const AL_LIGAR: Readonly<Record<Exclude<Forma, 'suelto' | 'bucle'>, string>> = {
  directa: '`f` se liga al faro. El compilador ve que es un temporal y hace que dure lo que `f`.',
  campo: '`f` se liga a un miembro del faro, y dura el faro entero.',
  funcion:
    '`la_misma` recibe una referencia y devuelve otra. El compilador solo ve el tipo de lo que devuelve, y no alarga nada.',
  llaves: 'El miembro de `f` se liga al faro. Con llaves, el faro pasa a durar lo que `f`.',
  parentesis: 'El miembro de `f` se liga al faro. Con paréntesis no se alarga nada.',
  new: 'El miembro de la caseta se liga al faro. En un `new` no se alarga nada.',
  valor: '`f` es el propio faro, y dura lo que cualquier variable.',
};

function alLigar(forma: Forma, edicion: Edicion): string {
  if (forma === 'suelto') return '';
  if (forma !== 'bucle') return AL_LIGAR[forma];
  return edicion === 'cpp23'
    ? 'El bucle guarda una referencia a las luces. Desde C++23, lo que nace en su cabecera dura hasta que él acaba.'
    : 'El bucle guarda una referencia a las luces, que se la ha dado una función. Con C++20 no se alarga nada.';
}

function contar({ momento, forma, edicion, encendido, seApaga }: Extract<Suceso, { tipo: 'pasa' }>): string {
  const enBucle = forma === 'bucle';
  switch (momento) {
    case 'nacer':
      return forma === 'valor'
        ? 'Se enciende el faro, y ya es `f`.'
        : 'Se enciende un faro que no tiene nombre.';
    case 'ligar':
      return alLigar(forma, edicion);
    case 'acabar': {
      const donde = enBucle ? 'Acaba la cabecera del bucle' : 'Punto y coma';
      if (!seApaga) return `${donde}. El faro sigue encendido.`;
      return `${donde}. El faro se apaga.${forma === 'suelto' ? '' : enBucle ? ' El bucle va a recorrer lo que había en él.' : ' `f` sigue ligada a él.'}`;
    }
    case 'mirar': {
      const seMira = enBucle ? 'En cada vuelta se lee una luz' : 'Se mira por `f`';
      return encendido
        ? `${seMira}, y el faro está encendido.`
        : `${seMira}, y ahí ya no hay ningún faro. El comportamiento es indefinido.`;
    }
    case 'cerrar':
      if (forma === 'suelto') return 'Llave de cierre. El faro ya se había apagado.';
      return seApaga
        ? `${enBucle ? 'Acaba el bucle' : 'Llave de cierre. Acaba `f`'}, y se apaga el faro.`
        : `${enBucle ? 'Acaba el bucle' : 'Llave de cierre. Acaba `f`'}.`;
  }
}

export const describirMomento = (momento: Momento, forma: Forma): string =>
  ({
    nacer: 'Se enciende el faro',
    ligar: forma === 'bucle' ? 'El bucle guarda su referencia' : 'Se declara `f`',
    acabar: forma === 'bucle' ? 'Acaba la cabecera' : 'Acaba la línea',
    mirar: forma === 'bucle' ? 'Se recorren las luces' : 'Se mira por `f`',
    cerrar: forma === 'bucle' ? 'Acaba el bucle' : 'Se cierra la llave',
  })[momento];

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'El programa ha acabado.' };
  const { momento, seApaga, forma } = suceso;
  const cambiaF =
    forma !== 'suelto' &&
    (momento === (forma === 'valor' ? 'nacer' : 'ligar') || momento === 'cerrar' || seApaga);
  return {
    texto: contar(suceso),
    categoria: 'norma',
    piezas: [
      'programa',
      idDeLinea(lineaDe(momento)),
      ...(momento === 'nacer' || seApaga ? ['faro'] : []),
      ...(cambiaF ? ['f'] : []),
    ],
  };
}
