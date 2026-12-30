import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int Fraccion::de(int total) const {
    return total * num_ / den_;
}
`;

const diseccion: Diseccion = {
  id: 'dis-funcion-miembro-const',
  titulo: 'El `const` que va detrás de los paréntesis',
  pregunta: '¿Qué promete ese `const`, y a quién se lo promete?',
  gramatica: 'cpp',
  texto,
  seLee:
    'La función de, de la clase Fraccion, recibe un total entero, promete no cambiar la fracción con la que se la llama y devuelve el total por el número de arriba, partido por el de abajo.',
  tramos: {
    respuesta: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    clase: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 15 }],
    nombre: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 17 }],
    parametros: [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 28 }],
    promesa: [{ linea: 1, columna: 29, lineaFinal: 1, columnaFinal: 34 }],
    cuerpo: [{ linea: 1, columna: 35, lineaFinal: 3, columnaFinal: 2 }],
    'cuerpo/total': [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 17 }],
    'cuerpo/num': [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 24 }],
    'cuerpo/den': [{ linea: 2, columna: 27, lineaFinal: 2, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'respuesta',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'El tipo de lo que devuelve la función, un número entero de gramos.',
      porQue: 'Quien la llama tiene que saber qué recibe.',
    },
    {
      id: 'clase',
      padre: null,
      nombre: '`Fraccion::`',
      categoria: 'norma',
      queEs: 'Dice que la función es de la clase `Fraccion`, aunque su cuerpo esté escrito fuera de ella.',
      porQue: 'Otra clase puede tener también una función llamada `de`.',
      sinElla: 'Sería una función suelta. No podría llevar `const` ahí detrás ni usar `num_`.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`de`',
      categoria: 'norma',
      queEs: 'El nombre de la función. `media.de(1000)` se lee «la media de 1000».',
      porQue: 'Hace falta un nombre para llamarla.',
    },
    {
      id: 'parametros',
      padre: null,
      nombre: '`(int total)`',
      categoria: 'norma',
      queEs: 'El único parámetro que se escribe. Hay otro delante que no se ve, la dirección de la fracción.',
      porQue: 'Es la cantidad de la que se quiere la fracción.',
      sinElla: 'No habría nada que multiplicar.',
    },
    {
      id: 'promesa',
      padre: null,
      nombre: '`const`',
      ingles: 'const member function',
      categoria: 'norma',
      queEs: 'Se refiere al parámetro que no se ve. Dentro de la función, `this` es un `const Fraccion*`.',
      porQue: 'No está en la lista de parámetros, así que su `const` se pone detrás del paréntesis.',
      sinElla:
        'Una fracción `const` no podría llamar a esta función, porque nada le aseguraría que no la va a cambiar.',
      detalle: [
        'Forma parte del tipo de la función. Una clase puede tener dos funciones que solo se distingan en él, y se elige según si el objeto es `const`.',
        'Alcanza a los miembros, y no a lo que haya al otro lado de un puntero. Si `num_` fuera un puntero no se le podría dar otra dirección, pero sí cambiar el entero al que apunta.',
      ],
      termino: 'puntero-this',
      cita: { recurso: CPP23, lugar: '§7.5.2, párr. 1' },
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Calcula y devuelve. No escribe en ningún miembro.',
      porQue: 'Es el trabajo de la función.',
      detalle: [
        'Una línea como `num_ = 0;` aquí no compila. GCC dice que `num_` está «in read-only object».',
      ],
    },
    {
      id: 'cuerpo/total',
      padre: 'cuerpo',
      nombre: '`total`',
      categoria: 'norma',
      queEs: 'El parámetro. Es una copia, y el `const` de arriba no habla de él.',
      porQue: 'Se podría cambiar dentro de la función sin que nadie se enterase fuera.',
    },
    {
      id: 'cuerpo/num',
      padre: 'cuerpo',
      nombre: '`num_`',
      categoria: 'norma',
      queEs: 'El número de arriba de la fracción con la que se ha llamado. Es `this->num_`.',
      porQue: 'No hay ninguna variable con ese nombre en la función, y el compilador lo busca en la clase.',
    },
    {
      id: 'cuerpo/den',
      padre: 'cuerpo',
      nombre: '`den_`',
      categoria: 'norma',
      queEs: 'El de abajo, `this->den_`.',
      porQue:
        'Se divide entre él sin comprobar que no sea 0, porque la clase ya lo ha comprobado al crear la fracción.',
      termino: 'invariante-de-clase',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'promesa',
      hacia: 'cuerpo/num',
      explicacion: 'Se llega a él por un puntero a algo `const`, y solo se puede leer.',
      cita: { recurso: CPP23, lugar: '§7.5.2, párr. 1' },
    },
    {
      tipo: 'controla',
      desde: 'promesa',
      hacia: 'cuerpo/den',
      explicacion: 'Lo mismo, y así ninguna función `const` puede meter un 0 abajo.',
    },
    {
      tipo: 'alimenta',
      desde: 'parametros',
      hacia: 'cuerpo/total',
      explicacion: 'El valor que escribe quien llama.',
    },
    {
      tipo: 'necesita',
      desde: 'promesa',
      hacia: 'clase',
      explicacion: 'Una función suelta no tiene objeto, y no habría a qué aplicarle el `const`.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo/num',
      hacia: 'clase',
      explicacion: 'Es ese nombre el que dice en qué clase buscar `num_`.',
    },
    {
      tipo: 'describe',
      desde: 'clase',
      hacia: 'nombre',
      explicacion: 'Juntos forman el nombre completo, `Fraccion::de`.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuerpo',
      hacia: 'respuesta',
      explicacion: 'Lo que hay detrás de `return` tiene que poder ser un `int`.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Llamarla con una fracción `const`',
      pasos: [
        { pieza: 'nombre', texto: 'Con `const Fraccion media{1, 2};` se escribe `media.de(1000)`.' },
        {
          pieza: 'promesa',
          texto: 'El compilador mira si la función promete no cambiar el objeto. Lo promete, y deja pasar.',
        },
        { pieza: 'cuerpo/total', texto: 'El 1000 llega en `total`.' },
        { pieza: 'cuerpo/num', texto: 'Se multiplica por el 1 de `media`.' },
        { pieza: 'cuerpo/den', texto: 'Se divide entre su 2. Salen 500.' },
      ],
    },
    {
      id: 'sin-promesa',
      titulo: 'La misma llamada, sin el `const`',
      pasos: [
        { pieza: 'nombre', texto: 'Se escribe otra vez `media.de(1000)`, y `media` sigue siendo `const`.' },
        {
          pieza: 'promesa',
          texto:
            'Si se borra esta palabra, GCC contesta «passing ‘const Fraccion’ as ‘this’ argument discards qualifiers». Aparece `this` aunque nadie lo haya escrito.',
        },
        {
          pieza: 'cuerpo',
          texto: 'Da igual que el cuerpo no cambie nada. Al compilador le vale lo que dice la primera línea.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.5.2, §9.3.4.6 y §11.4.3' }],
};

export default diseccion;
