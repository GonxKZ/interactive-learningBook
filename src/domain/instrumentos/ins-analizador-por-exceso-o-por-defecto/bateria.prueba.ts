import { describe, expect, it } from 'vitest';
import { BATERIA } from './bateria.ts';
import type { Valores } from './funcion.ts';
import { entradaQueFalla, escribirFuncion } from './funcion.ts';

interface Ficha {
  readonly id: string;
  /** El valor de cada entrada: desde cuál, hasta cuál y con cuál la prueba quien la prueba una vez. */
  readonly entradas: readonly (readonly [string, number, number, number])[];
  readonly falla: Valores | null;
  readonly texto: string;
}

const GRADOS = [['grados', -10, 40, 8]] as const;

/** Lo que lee el lector, y la primera entrada con la que cada una usa su variable sin valor. */
const FICHAS: readonly Ficha[] = [
  {
    id: 'abrigo',
    entradas: GRADOS,
    falla: null,
    texto: `int abrigo(int grados) {
    int capas;
    if (grados < 15) {
        capas = 2;
    }
    if (grados < 15) {
        return capas;
    }
    return 0;
}`,
  },
  {
    id: 'abrigo-con-funcion',
    entradas: GRADOS,
    falla: null,
    texto: `int abrigo_2(int grados) {
    int capas;
    if (grados < 15) {
        capas = 2;
    }
    if (hace_frio(grados)) {
        return capas;
    }
    return 0;
}`,
  },
  {
    id: 'abrigo-hasta-veinte',
    entradas: GRADOS,
    falla: { grados: 15 },
    texto: `int abrigo_3(int grados) {
    int capas;
    if (grados < 15) {
        capas = 2;
    }
    if (grados < 20) {
        return capas;
    }
    return 0;
}`,
  },
  {
    id: 'billete',
    entradas: [['edad', 0, 99, 30]],
    falla: null,
    texto: `int billete(int edad) {
    int euros;
    if (edad < 12) {
        euros = 1;
    } else {
        euros = 2;
    }
    return euros;
}`,
  },
  {
    id: 'descuento',
    entradas: [['edad', 0, 99, 8]],
    falla: { edad: 18 },
    texto: `int descuento(int edad) {
    int euros;
    if (edad < 18) {
        euros = 5;
    } else {
        if (edad >= 65) {
            euros = 3;
        }
    }
    return euros;
}`,
  },
  {
    id: 'turno',
    entradas: [['hora', 0, 23, 9]],
    falla: null,
    texto: `int turno(int hora) {
    int numero;
    if (hora < 12) {
        numero = 1;
    }
    if (hora >= 12) {
        numero = 2;
    }
    return numero;
}`,
  },
  {
    id: 'turno-con-hueco',
    entradas: [['hora', 0, 23, 9]],
    falla: { hora: 12 },
    texto: `int turno_2(int hora) {
    int numero;
    if (hora < 12) {
        numero = 1;
    }
    if (hora >= 13) {
        numero = 2;
    }
    return numero;
}`,
  },
  {
    id: 'termometro',
    entradas: [],
    falla: null,
    texto: `int termometro(void) {
    int lectura;
    medir(&lectura);
    return lectura;
}`,
  },
  {
    id: 'termometro-roto',
    entradas: [],
    falla: {},
    texto: `int termometro_2(void) {
    int lectura;
    mostrar(&lectura);
    return lectura;
}`,
  },
  {
    id: 'propina',
    entradas: [['cuenta', 0, 50, 20]],
    falla: { cuenta: 0 },
    texto: `int propina(int cuenta) {
    int euros;
    return euros;
}`,
  },
  {
    id: 'puntos',
    entradas: [['goles', 0, 9, 3]],
    falla: null,
    texto: `int puntos(int goles) {
    int total;
    total = 0;
    if (goles >= 1) {
        total = 3;
    }
    return total;
}`,
  },
  {
    id: 'tarifa',
    entradas: [
      ['dia', 0, 6, 1],
      ['hora', 0, 23, 10],
    ],
    falla: { dia: 0, hora: 22 },
    texto: `int tarifa(int dia, int hora) {
    int euros;
    if (dia < 5) {
        if (hora < 22) {
            euros = 1;
        }
    } else {
        euros = 2;
    }
    return euros;
}`,
  },
];

describe('las doce funciones', () => {
  it('están todas, y en este orden', () => {
    expect(BATERIA.map(({ id }) => id)).toEqual(FICHAS.map(({ id }) => id));
  });

  it.each(BATERIA.map((funcion, lugar) => ({ id: funcion.id, funcion, ficha: FICHAS[lugar] })))(
    '$id se lee así y falla donde tiene que fallar',
    ({ funcion, ficha }) => {
      expect(escribirFuncion(funcion)).toBe(ficha?.texto);
      expect(
        funcion.entradas.map(({ nombre, desde, hasta, prueba }) => [nombre, desde, hasta, prueba]),
      ).toEqual(ficha?.entradas);
      expect(entradaQueFalla(funcion)).toEqual(ficha?.falla);
    },
  );
});
