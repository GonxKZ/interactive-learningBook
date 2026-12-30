import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `friend std::ostream& operator<<(std::ostream& salida, const Fraccion& f) {
    return salida << f.num_ << '/' << f.den_;
}
`;

const diseccion: Diseccion = {
  id: 'dis-amigo-oculto',
  titulo: 'Un `<<` para tu clase',
  pregunta: '¿Por qué esta función se escribe dentro de la clase si no es de la clase?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para escribir una fracción en una salida, escribe el número de arriba, una barra y el de abajo, y devuelve la misma salida.',
  tramos: {
    funcion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 73 }],
    'funcion/friend': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'funcion/devuelve': [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 21 }],
    'funcion/nombre': [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 32 }],
    'funcion/salida': [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 53 }],
    'funcion/fraccion': [{ linea: 1, columna: 55, lineaFinal: 1, columnaFinal: 72 }],
    cuerpo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 46 }],
    'cuerpo/numero': [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 28 }],
    'cuerpo/privado': [
      { linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 28 },
      { linea: 2, columna: 39, lineaFinal: 2, columnaFinal: 45 },
    ],
  },
  piezas: [
    {
      id: 'funcion',
      padre: null,
      nombre: 'La función',
      ingles: 'hidden friend',
      categoria: 'norma',
      queEs: 'Una función libre con dos parámetros, que está escrita dentro de `Fraccion`.',
      porQue:
        'Es donde quien lee la clase la va a buscar, y el compilador la encuentra a partir de una fracción.',
      termino: 'amigo-oculto',
    },
    {
      id: 'funcion/friend',
      padre: 'funcion',
      nombre: '`friend`',
      categoria: 'norma',
      queEs: 'Dice que la función no es un miembro y que puede usar lo privado de la clase.',
      porQue: 'Hace dos trabajos. Le da permiso, y permite escribir una función libre aquí dentro.',
      sinElla:
        'Sería un miembro con dos parámetros además de `*this`. `<<` solo admite dos operandos, y no compilaría.',
      cita: cpp23('§11.8.4, párr. 1'),
    },
    {
      id: 'funcion/devuelve',
      padre: 'funcion',
      nombre: 'Devuelve la salida',
      categoria: 'norma',
      queEs: 'Una referencia a la misma salida que ha recibido.',
      porQue:
        'En `std::cout << a << b` se escribe primero `a`, y lo que devuelve es lo que recibe el segundo `<<`.',
      sinElla:
        'Con `void`, `std::cout << a << b` no compilaría, porque el segundo no tendría dónde escribir.',
    },
    {
      id: 'funcion/nombre',
      padre: 'funcion',
      nombre: '`operator<<`',
      categoria: 'norma',
      queEs: 'El mismo signo que desplaza bits en un entero.',
      porQue: 'La biblioteca lo eligió para escribir, y tu tipo se une a esa costumbre.',
      detalle: [
        'Conserva la precedencia que tenía. `std::cout << a == b` se lee `(std::cout << a) == b`, y hacen falta paréntesis.',
      ],
    },
    {
      id: 'funcion/salida',
      padre: 'funcion',
      nombre: 'El operando izquierdo',
      categoria: 'norma',
      queEs: 'La salida, que puede ser la pantalla, un archivo o un texto en memoria.',
      porQue:
        'Va por referencia porque una salida no se puede copiar, y sin `const` porque escribir la cambia.',
    },
    {
      id: 'funcion/fraccion',
      padre: 'funcion',
      nombre: 'El operando derecho',
      categoria: 'norma',
      queEs: 'La fracción. Solo se lee.',
      porQue: 'Es el argumento que lleva al compilador hasta esta función.',
      sinElla: 'Sin ningún parámetro de la clase, nadie podría encontrar la función.',
      cita: cpp23('§6.5.4, párr. 4'),
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'Lo que escribe',
      categoria: 'norma',
      queEs: 'Tres `<<` seguidos, con un entero, un carácter y otro entero.',
      porQue: 'Esos ya sabe hacerlos la biblioteca. Un operador nuevo se apoya en los que hay.',
      detalle: ['No pone un salto de línea al final. Eso lo decide quien escribe la frase entera.'],
    },
    {
      id: 'cuerpo/numero',
      padre: 'cuerpo',
      nombre: 'El primero de los tres',
      categoria: 'norma',
      queEs: 'Escribe el número de arriba y devuelve `salida`, que es donde escribirá el siguiente.',
      porQue: '`<<` se agrupa por la izquierda, y por eso los tres salen en el orden en que se leen.',
    },
    {
      id: 'cuerpo/privado',
      padre: 'cuerpo',
      nombre: '`f.num_` y `f.den_`',
      categoria: 'norma',
      queEs: 'Dos miembros privados de la fracción.',
      porQue: 'Los puede leer por ser amiga. Desde cualquier otra función libre no compilaría.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'funcion/friend',
      hacia: 'funcion',
      explicacion: 'La convierte en una función libre aunque esté escrita dentro.',
    },
    {
      tipo: 'protege',
      desde: 'funcion/friend',
      hacia: 'cuerpo/privado',
      explicacion: 'Es el permiso para leer lo privado.',
    },
    {
      tipo: 'equivale',
      desde: 'funcion/devuelve',
      hacia: 'funcion/salida',
      explicacion: 'Lo que se devuelve es la misma salida que ha llegado.',
    },
    {
      tipo: 'describe',
      desde: 'funcion/nombre',
      hacia: 'funcion',
      explicacion: 'Es el signo que se define.',
    },
    {
      tipo: 'necesita',
      desde: 'funcion',
      hacia: 'funcion/fraccion',
      explicacion: 'Por este argumento se la encuentra.',
    },
    {
      tipo: 'alimenta',
      desde: 'funcion/salida',
      hacia: 'cuerpo/numero',
      explicacion: 'Es donde se escribe.',
    },
    {
      tipo: 'alimenta',
      desde: 'funcion/fraccion',
      hacia: 'cuerpo/privado',
      explicacion: 'De ella salen los dos números.',
    },
    {
      tipo: 'precede',
      desde: 'cuerpo/numero',
      hacia: 'cuerpo',
      explicacion: 'Va antes que los otros dos `<<`.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuerpo',
      hacia: 'funcion/devuelve',
      explicacion: 'El último `<<` da la salida, y es lo que se devuelve.',
    },
  ],
  recorridos: [
    {
      id: 'escribir',
      titulo: 'Escribir `std::cout << mitad`',
      pasos: [
        {
          pieza: 'funcion/fraccion',
          texto: '`mitad` es una `Fraccion`, y el compilador mira dentro de esa clase.',
        },
        { pieza: 'funcion/nombre', texto: 'Encuentra un `operator<<` amigo que admite los dos operandos.' },
        { pieza: 'cuerpo/numero', texto: 'Escribe el 1.' },
        { pieza: 'cuerpo', texto: 'Después la barra y el 2.' },
        { pieza: 'funcion/devuelve', texto: 'Y devuelve `std::cout`, por si hay otro `<<` detrás.' },
      ],
    },
  ],
  fuentes: [
    cpp23('§6.5.4 y §11.8.4'),
    { recurso: '07-book-2000-eckel-thinking-in-cpp-vol1', lugar: 'cap. 12, «Non-member operators»' },
  ],
};

export default diseccion;
