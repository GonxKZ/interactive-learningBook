/**
 * Doce lenguajes con sus cuatro fechas. Cada fecha lleva el documento que la dice, y donde no hay documento no hay
 * fecha: queda escrito si es que no existe o si es que aquí no se sabe.
 */

export const FECHAS = ['invencion', 'primera', 'norma', 'adopcion'] as const;
export type Fecha = (typeof FECHAS)[number];

interface Fuente {
  readonly recurso: string;
  readonly lugar: string;
}

export interface Fechada {
  readonly ano: number;
  /** Falta cuando la fuente no lo dice. */
  readonly mes: number | null;
  /** Cómo lo dice la fuente: «diciembre de 1989», «finales de 2007». */
  readonly cuando: string;
  readonly que: string;
  readonly fuente: Fuente;
}

export interface Vacia {
  readonly falta: 'no-hay' | 'no-se-sabe';
  readonly porque: string;
}

export type Marca = Fechada | Vacia;

export interface Lenguaje {
  readonly nombre: string;
  readonly marcas: Readonly<Record<Fecha, Marca>>;
}

const BACKUS = '05-1978-backus-hopl1-history-of-fortran';
const RITCHIE = '05-1993-ritchie-hopl2-development-of-c-language-pdf';
const R7RS = '05-2013-shinn-cowan-gleckler-r7rs-scheme-report';
const HISTORIA_DE_ML = '05-2020-macqueen-harper-reppy-hopl4-history-of-standard-ml';
const MILNER = '05-1978-milner-theory-of-type-polymorphism';
const HOPL2 = '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991';
const HOPL3 = '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006';
const HOPL4 = '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020';
const ARMSTRONG = '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis';
const HASKELL = '05-2007-hudak-et-al-hopl3-history-of-haskell';
const CWI = '05-2009-vanrossum-personal-history-cwi';
const JAVASCRIPT = '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years';
const PIKE = '05-2012-pike-go-at-google-language-design';
const HOARE = '05-2010-hoare-project-servo-rust-intro-talk';
const RUST_1 = '05-2015-rust-blog-announcing-rust-1-0';

const el = (
  ano: number,
  mes: number | null,
  cuando: string,
  que: string,
  recurso: string,
  lugar: string,
): Fechada => ({ ano, mes, cuando, que, fuente: { recurso, lugar } });
const noHay = (porque: string): Vacia => ({ falta: 'no-hay', porque });
const noSeSabe = (porque: string): Vacia => ({ falta: 'no-se-sabe', porque });

const SIN_NORMA = 'No la ha publicado ningún organismo de normas.';
const SIN_FECHA = 'Ninguno de los documentos que tenemos la da.';

export const LENGUAJES = {
  fortran: {
    nombre: 'FORTRAN',
    marcas: {
      invencion: el(1953, 12, 'diciembre de 1953', 'Backus lo propone por carta a su jefe', BACKUS, 'p. 166'),
      primera: el(1957, 4, 'abril de 1957', 'se reparte a todos los que tienen un IBM 704', BACKUS, 'p. 173'),
      norma: noSeSabe(
        'Tiene varias normas, y ninguno de los documentos que tenemos dice de cuándo es la primera.',
      ),
      adopcion: el(
        1958,
        4,
        'abril de 1958',
        'más de la mitad de 26 centros con un 704 lo usan para más de la mitad de sus problemas',
        BACKUS,
        'p. 177',
      ),
    },
  },
  c: {
    nombre: 'C',
    marcas: {
      invencion: el(1971, null, '1971', 'Ritchie empieza a ampliar B', RITCHIE, 'p. 6'),
      primera: el(1973, 1, 'principios de 1973', 'lo esencial del C de hoy está hecho', RITCHIE, 'p. 9'),
      norma: el(1989, 12, 'finales de 1989', 'el comité X3J11 de ANSI entrega la norma', RITCHIE, 'p. 10'),
      adopcion: el(
        1980,
        null,
        'los años ochenta',
        'se extiende a casi todas las máquinas y sistemas',
        RITCHIE,
        'p. 10',
      ),
    },
  },
  ml: {
    nombre: 'ML',
    marcas: {
      invencion: el(1973, null, '1973', 'Milner empieza LCF en Edimburgo', HISTORIA_DE_ML, '§1, p. 4'),
      primera: el(1976, null, 'casi dos años antes de 1978', 'funciona dentro de LCF', MILNER, '§1, p. 349'),
      norma: noHay('Standard ML está definido en un libro de 1990, que no es de ningún organismo.'),
      adopcion: noSeSabe(SIN_FECHA),
    },
  },
  scheme: {
    nombre: 'Scheme',
    marcas: {
      invencion: el(1975, null, '1975', 'sale la primera descripción', R7RS, '«Background», p. 3'),
      primera: noSeSabe('Consta que en 1978 ya había una en el MIT, y no cuál fue la primera.'),
      norma: el(1991, null, '1991', 'el IEEE publica la suya', R7RS, '«Background», p. 3'),
      adopcion: el(
        1981,
        null,
        '1981 y 1982',
        'se usa para dar clase en tres universidades',
        R7RS,
        '«Background», p. 3',
      ),
    },
  },
  cpp: {
    nombre: 'C++',
    marcas: {
      invencion: el(1979, 4, 'abril de 1979', 'Stroustrup empieza «C con clases»', HOPL4, '§2.1, p. 7'),
      primera: el(
        1979,
        10,
        'octubre de 1979',
        'funciona un preprocesador y tiene un usuario',
        HOPL2,
        '§2.2, p. 4, y p. 36',
      ),
      norma: el(1998, null, '1998', 'la primera de ISO', HOPL3, 'pp. 1 y 6'),
      adopcion: el(1985, 10, 'octubre de 1985', 'se vende, y se calculan 500 usuarios', HOPL2, 'pp. 1 y 36'),
    },
  },
  erlang: {
    nombre: 'Erlang',
    marcas: {
      invencion: el(1986, null, '1986', 'Armstrong le añade procesos a Prolog', ARMSTRONG, '§1.1, p. 3'),
      primera: el(1987, 12, 'finales de 1987', 'funciona, escrito en Prolog', ARMSTRONG, '§1.1, p. 3'),
      norma: noHay(SIN_NORMA),
      adopcion: el(1993, null, '1993', 'Ericsson lo vende fuera', ARMSTRONG, '§1.1, p. 5'),
    },
  },
  haskell: {
    nombre: 'Haskell',
    marcas: {
      invencion: el(
        1987,
        9,
        'septiembre de 1987',
        'una reunión decide hacer un lenguaje común',
        HASKELL,
        '§1, p. 1',
      ),
      primera: el(1990, 8, 'agosto de 1990', 'hbc está casi entero', HASKELL, '§9.2, p. 29'),
      norma: noHay('Lo define un informe que escribió su propio comité.'),
      adopcion: noSeSabe(SIN_FECHA),
    },
  },
  python: {
    nombre: 'Python',
    marcas: {
      invencion: el(
        1989,
        12,
        'finales de diciembre de 1989',
        'Van Rossum se pone con él',
        CWI,
        'párrafo «With the naming issue settled»',
      ),
      primera: el(
        1990,
        1,
        'primeros meses de 1990',
        'hay una versión que funciona',
        CWI,
        'párrafo «With the naming issue settled»',
      ),
      norma: noHay(SIN_NORMA),
      adopcion: el(
        1991,
        2,
        'febrero de 1991',
        'se publica, y llegan muchas respuestas',
        CWI,
        'párrafo «On February 20, 1991»',
      ),
    },
  },
  java: {
    nombre: 'Java',
    marcas: {
      invencion: noSeSabe('El libro blanco de 1996 cuenta para qué se empezó, y no cuándo.'),
      primera: el(
        1995,
        4,
        'como tarde, abril de 1995',
        'Sun reparte una versión de pruebas',
        JAVASCRIPT,
        'apéndice E.1, p. 136',
      ),
      norma: noHay('Su especificación es de quien lo hace, y no de un organismo de normas.'),
      adopcion: el(
        1995,
        9,
        'septiembre de 1995',
        'va dentro de la primera beta de Netscape 2.0',
        JAVASCRIPT,
        'apéndice E.1, p. 136',
      ),
    },
  },
  javascript: {
    nombre: 'JavaScript',
    marcas: {
      invencion: el(1995, 5, 'mayo de 1995', 'los diez días de Eich', JAVASCRIPT, '§2.2, p. 9'),
      primera: el(
        1995,
        5,
        'mayo de 1995',
        'el prototipo se enseña a los ingenieros de Netscape',
        JAVASCRIPT,
        '§2.2, p. 9',
      ),
      norma: el(1997, 6, 'junio de 1997', 'la primera edición de ECMA-262', JAVASCRIPT, '§1, figura 1, p. 5'),
      adopcion: el(
        1995,
        9,
        'septiembre de 1995',
        'va dentro de la primera beta de Netscape 2.0',
        JAVASCRIPT,
        '§2.2, p. 10',
      ),
    },
  },
  rust: {
    nombre: 'Rust',
    marcas: {
      invencion: el(
        2006,
        1,
        'cuatro años y medio antes de julio de 2010',
        'Hoare empieza en sus ratos libres',
        HOARE,
        'p. 2',
      ),
      primera: el(
        2010,
        7,
        'como tarde, julio de 2010',
        'funciona, en bruto, el 90 % del lenguaje',
        HOARE,
        '«Implementation status»',
      ),
      norma: noHay(SIN_NORMA),
      adopcion: el(
        2015,
        5,
        'mayo de 2015',
        'sale la 1.0, que promete no romper los programas',
        RUST_1,
        '«What does it mean for Rust to be 1.0?»',
      ),
    },
  },
  go: {
    nombre: 'Go',
    marcas: {
      invencion: el(2007, 12, 'finales de 2007', 'se concibe en Google', PIKE, '§1 y §6'),
      primera: noSeSabe(SIN_FECHA),
      norma: noHay(SIN_NORMA),
      adopcion: noSeSabe(SIN_FECHA),
    },
  },
} as const satisfies Readonly<Record<string, Lenguaje>>;

export type IdLenguaje = keyof typeof LENGUAJES;

export const esFechada = (marca: Marca): marca is Fechada => 'ano' in marca;
