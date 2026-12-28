/** Cinco operaciones que valen para más de un tipo, y lo que pasa al darle a cada una cosas distintas. */

export const DATOS = ['entero', 'real', 'texto', 'circulo', 'cuadrado'] as const;
export type Dato = (typeof DATOS)[number];

export type IdOperacion = 'suma' | 'ultimo' | 'mitad' | 'describe' | 'al-cuadrado';

export type Respuesta =
  | {
      readonly vale: true;
      /** El trozo de programa que se ejecuta, con el nombre que le da quien lo ha escrito. */
      readonly cuerpo: string;
      /** Lo que se le hace al dato antes de dárselo. */
      readonly conversion: string | null;
      /** La operación que ese trozo coge de una tabla que depende del tipo. */
      readonly deLaTabla: string | null;
    }
  | { readonly vale: false; readonly porque: string };

/** Un trozo de programa. Está escrito antes de que nadie lo llame. */
export interface Trozo {
  readonly cuerpo: string;
  /** Lo que tiene que ser el dato para que se pueda ejecutar con él. */
  readonly pide: string;
}

export interface Operacion {
  readonly nombre: string;
  readonly lenguaje: 'C++' | 'Rust';
  readonly escrita: string;
  readonly trozos: readonly Trozo[];
  /** Cómo se escribe la llamada con cada clase de dato. */
  readonly llamada: (dato: Dato) => string;
  readonly responder: (dato: Dato) => Respuesta;
}

const ejecuta = (
  cuerpo: string,
  { conversion = null, deLaTabla = null }: { conversion?: string | null; deLaTabla?: string | null } = {},
): Respuesta => ({ vale: true, cuerpo, conversion, deLaTabla });
const rechaza = (porque: string): Respuesta => ({ vale: false, porque });

const NOMBRES: Readonly<Record<Dato, string>> = {
  entero: 'un entero',
  real: 'un real',
  texto: 'un texto',
  circulo: 'un círculo',
  cuadrado: 'un cuadrado',
};
export const nombreDe = (dato: Dato): string => NOMBRES[dato];

const VALORES: Readonly<Record<Dato, string>> = {
  entero: '3',
  real: '3.5',
  texto: 'nombre',
  circulo: 'circulo',
  cuadrado: 'cuadrado',
};
const VARIOS: Readonly<Record<Dato, string>> = {
  entero: 'enteros',
  real: 'reales',
  texto: 'textos',
  circulo: 'circulos',
  cuadrado: 'cuadrados',
};

export const OPERACIONES: Readonly<Record<IdOperacion, Operacion>> = {
  suma: {
    nombre: 'El signo `+`',
    lenguaje: 'C++',
    escrita: 'Hay una suma para cada tipo que la tiene, y todas se llaman `+`.',
    trozos: [
      { cuerpo: 'la suma de enteros', pide: '`int`' },
      { cuerpo: 'la suma de reales', pide: '`double`' },
      { cuerpo: 'la que pega dos textos', pide: '`string`' },
    ],
    llamada: (dato) => `${VALORES[dato]} + ${VALORES[dato]}`,
    responder: (dato) => {
      if (dato === 'entero') return ejecuta('la suma de enteros');
      if (dato === 'real') return ejecuta('la suma de reales');
      return dato === 'texto'
        ? ejecuta('la que pega dos textos')
        : rechaza('nadie ha escrito una suma de figuras');
    },
  },
  ultimo: {
    nombre: '`ultimo`',
    lenguaje: 'C++',
    escrita: '`template <class T> T ultimo(const std::vector<T> &v)`, con un cuerpo para cualquier `T`.',
    trozos: [{ cuerpo: 'el cuerpo de `ultimo`', pide: 'lo que sea' }],
    llamada: (dato) => `ultimo(${VARIOS[dato]})`,
    responder: () => ejecuta('el cuerpo de `ultimo`'),
  },
  mitad: {
    nombre: '`mitad`',
    lenguaje: 'C++',
    escrita: '`double mitad(double x)`, que solo sabe de reales.',
    trozos: [{ cuerpo: 'el cuerpo de `mitad`', pide: 'un `double`' }],
    llamada: (dato) => `mitad(${VALORES[dato]})`,
    responder: (dato) => {
      if (dato === 'real') return ejecuta('el cuerpo de `mitad`');
      return dato === 'entero'
        ? ejecuta('el cuerpo de `mitad`', { conversion: 'El 3 se convierte antes en `3.0`' })
        : rechaza(`no hay manera de convertir ${nombreDe(dato)} en un real`);
    },
  },
  describe: {
    nombre: '`describe`',
    lenguaje: 'C++',
    escrita:
      '`void describe(const Figura &f)`. Las clases de los círculos y de los cuadrados heredan de `Figura`.',
    trozos: [{ cuerpo: 'el cuerpo de `describe`', pide: 'una `Figura`' }],
    llamada: (dato) => `describe(${VALORES[dato]})`,
    responder: (dato) =>
      dato === 'circulo' || dato === 'cuadrado'
        ? ejecuta('el cuerpo de `describe`')
        : rechaza(`${nombreDe(dato)} no es una \`Figura\``),
  },
  'al-cuadrado': {
    nombre: '`cuadrado`',
    lenguaje: 'Rust',
    escrita:
      '`fn cuadrado<T: Numero>(x: T) -> T`, y aparte, la multiplicación de cada tipo que es un `Numero`.',
    trozos: [{ cuerpo: 'el cuerpo de `cuadrado`', pide: 'un `Numero`' }],
    llamada: (dato) => `cuadrado(${VALORES[dato]})`,
    responder: (dato) => {
      if (dato === 'entero')
        return ejecuta('el cuerpo de `cuadrado`', { deLaTabla: 'el `por` de los enteros' });
      return dato === 'real'
        ? ejecuta('el cuerpo de `cuadrado`', { deLaTabla: 'el `por` de los reales' })
        : rechaza(`${nombreDe(dato)} no es un \`Numero\``);
    },
  },
};

export type Clase = 'parametrico' | 'inclusion' | 'sobrecarga' | 'coercion' | 'clase-de-tipos';

/** En qué clase cae. Sale de lo que hace la operación con todos los datos, sin mirar cómo se llama. */
export function clasificar(id: IdOperacion): Clase {
  const respuestas = DATOS.map((dato) => OPERACIONES[id].responder(dato));
  const buenas = respuestas.filter((respuesta) => respuesta.vale);
  if (new Set(buenas.map(({ cuerpo }) => cuerpo)).size > 1) return 'sobrecarga';
  if (buenas.some(({ conversion }) => conversion !== null)) return 'coercion';
  if (buenas.some(({ deLaTabla }) => deLaTabla !== null)) return 'clase-de-tipos';
  return buenas.length === DATOS.length ? 'parametrico' : 'inclusion';
}

/** Las que ya había cuando escribieron. */
type DeEntonces = Exclude<Clase, 'clase-de-tipos'>;
const SEGUN_STRACHEY: Readonly<Record<DeEntonces, string>> = {
  parametrico: 'paramétrico',
  sobrecarga: 'ad hoc',
  coercion: 'ad hoc',
  inclusion: 'no la tenía',
};
const SEGUN_CARDELLI_Y_WEGNER: Readonly<Record<DeEntonces, string>> = {
  parametrico: 'paramétrico, de los universales',
  inclusion: 'de inclusión, de los universales',
  sobrecarga: 'sobrecarga, de los ad hoc',
  coercion: 'coerción, de los ad hoc',
};
export const segunLosDos = (clase: Clase): string =>
  clase === 'clase-de-tipos'
    ? 'Es de 1989, y no la tenían ni Strachey ni Cardelli y Wegner'
    : `Para Strachey, ${SEGUN_STRACHEY[clase]}. Para Cardelli y Wegner, ${SEGUN_CARDELLI_Y_WEGNER[clase]}`;

export const POR_QUE: Readonly<Record<Clase, string>> = {
  parametrico: 'Hay un solo trozo de programa y vale para todo lo que se le ha dado, sin tocarlo.',
  inclusion: 'Hay un solo trozo, y vale para lo que pertenece a una clase, incluidas sus subclases.',
  sobrecarga: 'Hay un trozo distinto para cada tipo, y lo único que comparten es el nombre.',
  coercion: 'Hay un solo trozo que solo sabe de un tipo, y lo demás se convierte antes de llegar.',
  'clase-de-tipos':
    'El trozo que se ha escrito es uno, y dentro usa una operación que cambia con el tipo y que alguien le da.',
};
