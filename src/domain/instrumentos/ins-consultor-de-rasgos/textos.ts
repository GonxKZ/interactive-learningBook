/** Cómo se pregunta y por qué contesta eso. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Base, Capa, Estado, Rasgo, Suceso, Tipo } from './estado.ts';
import { RASGOS } from './estado.ts';
import { contesta, dondeMira, escribir, QUITA } from './tipos.ts';

/** En un identificador no caben los guiones bajos. */
export const idDeRasgo = (rasgo: Rasgo): IdPieza => `rasgo-${rasgo.replaceAll('_', '-')}`;
/** Las capas, desde fuera, y cada una dentro de la anterior. La última es la base. */
export const idDeCapa = (lugar: number): IdPieza => `tipo/${lugar + 1}`;

/** `is_const_v<T>`. */
export const comoSePregunta = (rasgo: Rasgo): string =>
  rasgo === 'is_same' ? 'is_same_v<T, int>' : `${rasgo}_v<T>`;

export const NOMBRE_DE_CAPA: Readonly<Record<Capa, string>> = {
  const: 'const',
  puntero: 'puntero',
  referencia: 'referencia',
  'de-lo-que-se-va': 'referencia &&',
};

const UNA: Readonly<Record<Capa, string>> = {
  const: 'el `const`',
  puntero: 'un puntero',
  referencia: 'una referencia',
  'de-lo-que-se-va': 'una referencia `&&`',
};
export const LA: Readonly<Record<Capa, string>> = {
  const: 'el `const`',
  puntero: 'el puntero',
  referencia: 'la referencia',
  'de-lo-que-se-va': 'la referencia',
};

const DE_LA_BASE: Readonly<
  Record<'is_class' | 'is_integral' | 'is_arithmetic', Readonly<Record<Base, string>>>
> = {
  is_class: {
    int: '`int` es un número',
    bool: '`bool` es un número para el lenguaje',
    char: '`char` es un número para el lenguaje',
    double: '`double` es un número',
    string: '`string` es una clase',
    'unique_ptr<int>': '`unique_ptr<int>` es una clase',
    'vector<unique_ptr<int>>': '`vector` es una clase, lleve lo que lleve',
  },
  is_integral: {
    int: '`int` es un entero',
    bool: 'Para el lenguaje, `bool` es un entero',
    char: 'Para el lenguaje, `char` es un entero',
    double: '`double` lleva decimales',
    string: '`string` es una clase',
    'unique_ptr<int>': '`unique_ptr<int>` es una clase',
    'vector<unique_ptr<int>>': '`vector` es una clase',
  },
  is_arithmetic: {
    int: 'Con `int` se hacen cuentas',
    bool: 'Para el lenguaje, con `bool` se hacen cuentas',
    char: 'Para el lenguaje, con `char` se hacen cuentas',
    double: 'Con `double` se hacen cuentas',
    string: '`string` es una clase',
    'unique_ptr<int>': '`unique_ptr<int>` es una clase',
    'vector<unique_ptr<int>>': '`vector` es una clase',
  },
};

function porQueSeCopia(tipo: Tipo, capa: Capa | undefined): string {
  switch (capa) {
    case 'referencia':
      return 'Copiar una referencia es ligar otra al mismo sitio';
    case 'de-lo-que-se-va':
      return 'Una referencia `&&` no se liga a algo que tiene nombre';
    case 'puntero':
      return 'Un puntero se copia siempre';
    case 'const':
    case undefined:
      if (tipo.base === 'unique_ptr<int>') return 'La copia de `unique_ptr` está eliminada';
      return tipo.base === 'vector<unique_ptr<int>>'
        ? '`vector` declara su copia para cualquier elemento, y no se mira si se puede escribir'
        : `\`${tipo.base}\` se copia`;
  }
}

/** Hay un `const` más adentro de donde se mira. */
const constEscondido = ({ capas }: Tipo): boolean => capas.indexOf('const') > 0;

/** La razón, sin el sí ni el no. */
export function porQue(rasgo: Rasgo, tipo: Tipo): string {
  const capa = tipo.capas[dondeMira(rasgo, tipo)];
  switch (rasgo) {
    case 'is_const':
      if (capa === undefined) return 'No hay ningún `const`';
      if (capa === 'const') return 'Lo de fuera es el `const`';
      return `Lo de fuera es ${UNA[capa]}${constEscondido(tipo) ? ', y el `const` está más adentro' : ''}`;
    case 'is_same':
      if (capa !== undefined) {
        return `${capa === 'const' ? 'Lleva un `const`' : `Es ${UNA[capa]}`}, y tiene que ser \`int\` y nada más`;
      }
      return tipo.base === 'int' ? 'Es `int`, sin nada alrededor' : `\`${tipo.base}\` es otro tipo`;
    case 'is_reference':
      return capa === undefined ? 'No hay nada por fuera' : `Lo de fuera es ${UNA[capa]}`;
    case 'is_copy_constructible':
      return porQueSeCopia(tipo, capa);
    case 'is_pointer':
      if (capa !== undefined) return `Es ${UNA[capa]}`;
      return tipo.base === 'unique_ptr<int>'
        ? '`unique_ptr<int>` es una clase, aunque lleve un puntero dentro'
        : `\`${tipo.base}\` no es un puntero`;
    case 'is_class':
    case 'is_integral':
    case 'is_arithmetic':
      return capa === undefined
        ? DE_LA_BASE[rasgo][tipo.base]
        : `Es ${UNA[capa]}, y no se mira a qué ${capa === 'puntero' ? 'apunta' : 'se liga'}`;
  }
}

export function describirAccion(accion: Accion, { capas, hechas }: Estado): string {
  if (accion.tipo === 'quitar') {
    const [capa] = capas;
    return capa === undefined ? 'No queda nada que quitar' : `Se quita ${LA[capa]}`;
  }
  const rasgo = RASGOS[hechas];
  return rasgo === undefined ? 'No queda ninguna pregunta' : `Se pregunta \`${comoSePregunta(rasgo)}\``;
}

const enPalabras = (cuantas: number): string =>
  cuantas === 0
    ? 'No cambia ninguna respuesta.'
    : cuantas === 1
      ? 'Cambia 1 respuesta.'
      : `Cambian ${cuantas} respuestas.`;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'contestada': {
      const { rasgo, de, dice } = suceso;
      return {
        texto: `\`${comoSePregunta(rasgo)}\` ${porQue(rasgo, de)}. Contesta que ${dice ? 'sí' : 'no'}.`,
        categoria: 'norma',
        piezas: [idDeRasgo(rasgo)],
      };
    }
    case 'quitada': {
      const { capa, queda, cambian } = suceso;
      return {
        texto: `\`${QUITA[capa]}\` quita ${LA[capa]}, y queda \`${escribir(queda)}\`. ${enPalabras(cambian.length)}`,
        categoria: 'norma',
        piezas: ['tipo', ...cambian.map(idDeRasgo)],
      };
    }
    case 'no-procede':
      return { texto: suceso.motivo };
  }
}

export const respuesta = (rasgo: Rasgo, tipo: Tipo): 'sí' | 'no' => (contesta(rasgo, tipo) ? 'sí' : 'no');
