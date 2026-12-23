/** Siete decisiones de diseño con dos salidas cada una, lo que favorece cada salida y quién lo dice. */

export type Criterio =
  'seguridad' | 'sencillez' | 'legibilidad' | 'codigo' | 'crecer' | 'comodidad' | 'implementacion';

export type IdDecision =
  'indices' | 'bloques' | 'asignar' | 'tamano' | 'salida' | 'operadores' | 'interrumpir';

export type IdLenguaje = 'c' | 'pascal' | 'java' | 'python';

export type Lado = 'una' | 'otra';

export interface Opcion {
  readonly que: string;
  readonly favorece: Criterio;
  readonly porque: string;
}

/** Cuando un lenguaje no toma ninguna de las dos salidas, se dice qué hace. */
export interface Aparte {
  readonly aparte: string;
}

export interface Decision {
  readonly id: IdDecision;
  readonly nombre: string;
  readonly pregunta: string;
  readonly opciones: Readonly<Record<Lado, Opcion>>;
  readonly toma: Readonly<Record<IdLenguaje, Lado | Aparte>>;
}

export const NOMBRE_DE_CRITERIO: Readonly<Record<Criterio, string>> = {
  seguridad: 'que los errores se detecten',
  sencillez: 'que sea sencillo por fuera',
  legibilidad: 'que se lea bien',
  codigo: 'que el código sea rápido',
  crecer: 'que no se quede corto',
  comodidad: 'que se escriba con poco',
  implementacion: 'que sea sencillo por dentro',
};

export const QUE_PIDE: Readonly<Record<Criterio, string>> = {
  seguridad:
    'Que un error lo encuentre el lenguaje, y cuanto antes mejor. Hoare lo pide también cuando el programa ya se ha entregado.',
  sencillez: 'Que quien lo usa pueda conocerlo entero y no tenga que ocuparse de lo que pasa debajo.',
  legibilidad: 'Que se entienda al leerlo, aunque cueste un poco más escribirlo.',
  codigo: 'Que el programa traducido no pierda tiempo.',
  crecer: 'Que se le pueda añadir lo que le falta sin salirse de él.',
  comodidad: 'Que haya que escribir pocas letras.',
  implementacion:
    'Que hacer el compilador o el sistema sea fácil, aunque la complicación le toque a quien lo usa.',
};

export const NOMBRE_DE_LENGUAJE: Readonly<Record<IdLenguaje, string>> = {
  c: 'C',
  pascal: 'el Pascal de 1981',
  java: 'Java',
  python: 'Python',
};

export const LENGUAJES: readonly IdLenguaje[] = ['c', 'pascal', 'java', 'python'];

export const DECISIONES: Readonly<Record<IdDecision, Decision>> = {
  indices: {
    id: 'indices',
    nombre: 'Los índices de un array',
    pregunta: '¿Se mira al ejecutar si el índice cae dentro?',
    opciones: {
      una: {
        que: 'se comprueban',
        favorece: 'seguridad',
        porque:
          'Un índice de más se detecta en el momento y siempre igual. Hoare pide que se haga también en el programa que se entrega.',
      },
      otra: {
        que: 'no se comprueban',
        favorece: 'codigo',
        porque: 'Son un par de instrucciones menos en cada acceso.',
      },
    },
    toma: { c: 'otra', pascal: 'una', java: 'una', python: 'una' },
  },
  bloques: {
    id: 'bloques',
    nombre: 'El final de un bloque',
    pregunta: '¿Lo dice la sangría o hace falta una marca?',
    opciones: {
      una: {
        que: 'lo dice la sangría',
        favorece: 'comodidad',
        porque: 'La sangría se pone de todas formas, y las marcas sobran.',
      },
      otra: {
        que: 'lleva una marca que lo cierra',
        favorece: 'seguridad',
        porque:
          'Los autores de Go vieron fallar programas porque alguien había movido la sangría de un trozo de Python metido dentro de otro archivo.',
      },
    },
    toma: { c: 'otra', pascal: 'otra', java: 'otra', python: 'una' },
  },
  asignar: {
    id: 'asignar',
    nombre: 'El signo de asignar',
    pregunta: '¿Se escribe «=» o «:=»?',
    opciones: {
      una: { que: 'se escribe «=»', favorece: 'comodidad', porque: 'Es un signo, en vez de dos.' },
      otra: {
        que: 'se escribe «:=»',
        favorece: 'legibilidad',
        porque: 'El «=» se queda para comparar, como en matemáticas.',
      },
    },
    toma: { c: 'una', pascal: 'otra', java: 'una', python: 'una' },
  },
  tamano: {
    id: 'tamano',
    nombre: 'El tamaño de un array',
    pregunta: '¿Forma parte de su tipo?',
    opciones: {
      una: {
        que: 'va en el tipo',
        favorece: 'seguridad',
        porque: 'El compilador rechaza un array que no tiene el tamaño que se esperaba.',
      },
      otra: {
        que: 'no va en el tipo',
        favorece: 'crecer',
        porque:
          'Con una función basta para ordenar arrays de cualquier tamaño, y se puede hacer una biblioteca.',
      },
    },
    toma: {
      c: 'otra',
      pascal: 'una',
      java: { aparte: 'cada array lleva guardado su tamaño y se le puede preguntar' },
      python: { aparte: 'las listas cambian de tamaño, y se les puede preguntar' },
    },
  },
  salida: {
    id: 'salida',
    nombre: 'El permiso para saltarse los tipos',
    pregunta: '¿Se puede decir que un valor es de otro tipo y que el compilador lo acepte?',
    opciones: {
      una: {
        que: 'se puede',
        favorece: 'crecer',
        porque: 'Sin eso no se puede escribir en el propio lenguaje la función que reparte la memoria.',
      },
      otra: {
        que: 'no se puede',
        favorece: 'seguridad',
        porque: 'Con un agujero así, el compilador ya no puede responder de ningún tipo del programa.',
      },
    },
    toma: {
      c: 'una',
      pascal: 'otra',
      java: { aparte: 'se puede pedir, y al ejecutar se comprueba si era verdad' },
      python: { aparte: 'el tipo va con cada valor y no hay compilador al que convencer' },
    },
  },
  operadores: {
    id: 'operadores',
    nombre: 'El «+» de los tipos nuevos',
    pregunta: '¿Se puede decir qué hace «+» con un tipo que ha escrito uno mismo?',
    opciones: {
      una: {
        que: 'se puede',
        favorece: 'crecer',
        porque: 'Lo que añade quien lo usa se escribe igual que lo que venía de fábrica.',
      },
      otra: {
        que: 'no se puede',
        favorece: 'sencillez',
        porque: 'Un «+» significa lo que dice el lenguaje, y no hay que buscar si alguien lo ha cambiado.',
      },
    },
    toma: { c: 'otra', pascal: 'otra', java: 'otra', python: 'una' },
  },
  interrumpir: {
    id: 'interrumpir',
    nombre: 'La lectura interrumpida',
    pregunta: 'Llega una señal en mitad de una lectura. ¿Quién la vuelve a empezar?',
    opciones: {
      una: {
        que: 'la repite quien la hace por dentro',
        favorece: 'sencillez',
        porque: 'Quien lee no se entera de que ha llegado una señal.',
      },
      otra: {
        que: 'la repite el programa, si mira el error',
        favorece: 'implementacion',
        porque: 'Al sistema le basta con devolver un error.',
      },
    },
    toma: {
      c: 'otra',
      pascal: { aparte: 'el lenguaje no tiene señales' },
      java: { aparte: 'el lenguaje no tiene señales' },
      python: 'una',
    },
  },
};

export const TODAS: readonly IdDecision[] = [
  'indices',
  'bloques',
  'asignar',
  'tamano',
  'salida',
  'operadores',
  'interrumpir',
];
