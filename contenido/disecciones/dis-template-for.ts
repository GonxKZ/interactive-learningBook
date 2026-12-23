import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const n5050 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const p1306 = (lugar: string) => ({ recurso: '08-paper-2025-katz-p1306r5-expansion-statements', lugar });
const expandir = (lugar: string) => ({ recurso: '08-spec-2026-eel-stmt-expand', lugar });

const texto = `template for (constexpr auto m : std::define_static_array(campos))
    std::println("{}", p.[:m:]);
`;

const diseccion: Diseccion = {
  id: 'dis-template-for',
  titulo: 'Un bucle con un tipo distinto en cada vuelta',
  pregunta: '¿Qué partes de este bucle desaparecen al compilar?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Por cada campo de la lista, deja escrita una línea que saque ese campo de `p`. La lista tiene que estar en un sitio que dure hasta que se acabe de expandir.',
  tramos: {
    cabecera: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 67 }],
    'cabecera/template-for': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    'cabecera/constexpr': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 24 }],
    'cabecera/m': [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 31 }],
    'cabecera/fijar': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 58 }],
    'cabecera/campos': [{ linea: 1, columna: 59, lineaFinal: 1, columnaFinal: 65 }],
    cuerpo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 33 }],
    'cuerpo/valor': [{ linea: 2, columna: 24, lineaFinal: 2, columnaFinal: 31 }],
    'cuerpo/m': [{ linea: 2, columna: 28, lineaFinal: 2, columnaFinal: 29 }],
  },
  piezas: [
    {
      id: 'cabecera',
      padre: null,
      nombre: 'La cabecera',
      categoria: 'norma',
      queEs: 'Lo que lee el compilador para saber cuántas copias hacer.',
      porQue: 'Al acabar de compilar no queda nada de ella.',
      cita: expandir('párr. 1'),
    },
    {
      id: 'cabecera/template-for',
      padre: 'cabecera',
      nombre: 'Expandir',
      categoria: 'norma',
      queEs: 'Pide una copia del cuerpo por elemento.',
      porQue: 'Se aprovechan dos palabras que ya estaban, y no hay que reservar ninguna nueva.',
      sinElla: 'Un `for` corriente compila el cuerpo una vez, y `m` no sería una constante.',
      cita: p1306('§3'),
    },
    {
      id: 'cabecera/constexpr',
      padre: 'cabecera',
      nombre: 'Una constante por copia',
      categoria: 'norma',
      queEs: 'Hace que `m` se sepa al compilar en cada bloque.',
      porQue: 'Dentro de un empalme solo cabe algo que se sepa al compilar.',
      sinElla: '`p.[:m:]` no compila.',
      cita: n5050('§8.7, párr. 5.2'),
    },
    {
      id: 'cabecera/m',
      padre: 'cabecera',
      nombre: 'El elemento',
      categoria: 'norma',
      queEs: 'El reflejo de un campo, distinto en cada copia.',
      porQue: 'Con `auto` valdría también para una lista de cosas de tipos distintos.',
    },
    {
      id: 'cabecera/fijar',
      padre: 'cabecera',
      nombre: 'Guardar la lista',
      categoria: 'norma',
      queEs: 'Copia los elementos a un array fijo.',
      porQue: 'La lista viene en un `vector`, y su memoria no puede pasar de la cuenta que la pidió.',
      sinElla: 'La lista no se puede guardar en la variable `constexpr` que usa el bucle por dentro.',
      cita: n5050('§21.4.3, párr. 16'),
    },
    {
      id: 'cabecera/campos',
      padre: 'cabecera',
      nombre: 'La lista',
      categoria: 'norma',
      queEs: 'La llamada a `nonstatic_data_members_of`, abreviada aquí con un nombre.',
      porQue: 'Su longitud es el número de copias.',
      cita: n5050('§21.4.11, párr. 11'),
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'La línea que se repite.',
      porQue: 'Es lo único que acaba en el programa, una vez por campo.',
      cita: expandir('párr. 5'),
    },
    {
      id: 'cuerpo/valor',
      padre: 'cuerpo',
      nombre: 'El campo que toca',
      categoria: 'norma',
      queEs: '`p.x` en la primera copia, `p.y` en la segunda.',
      porQue: 'Cada copia se compila por separado, y por eso el tipo puede cambiar.',
      cita: n5050('§7.5.9, párr. 2.3'),
    },
    {
      id: 'cuerpo/m',
      padre: 'cuerpo',
      nombre: 'El mismo elemento',
      categoria: 'norma',
      queEs: 'La constante de esta copia.',
      porQue: 'En un `for` corriente sería una variable, y el empalme no la aceptaría.',
    },
  ],
  fuentes: [expandir('párrs. 1 a 5'), p1306('§3'), n5050('§8.7')],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'cabecera/template-for',
      hacia: 'cuerpo',
      explicacion: 'Decide cuántas veces se escribe el cuerpo.',
    },
    {
      tipo: 'alimenta',
      desde: 'cabecera/campos',
      hacia: 'cabecera/fijar',
      explicacion: 'Una lista en memoria prestada entra, y sale otra que dura.',
    },
    {
      tipo: 'necesita',
      desde: 'cabecera/template-for',
      hacia: 'cabecera/fijar',
      explicacion: 'La lista tiene que seguir ahí mientras se expande.',
    },
    {
      tipo: 'alimenta',
      desde: 'cabecera/fijar',
      hacia: 'cabecera/m',
      explicacion: 'Cada copia recibe un elemento.',
    },
    {
      tipo: 'necesita',
      desde: 'cabecera/m',
      hacia: 'cabecera/constexpr',
      explicacion: 'Sin él, `m` sería una variable corriente, y un reflejo no puede estar en una.',
    },
    {
      tipo: 'equivale',
      desde: 'cabecera/m',
      hacia: 'cuerpo/m',
      explicacion: 'Es la misma constante dentro del cuerpo.',
    },
    {
      tipo: 'controla',
      desde: 'cuerpo/m',
      hacia: 'cuerpo/valor',
      explicacion: 'Según el campo que represente, cambian el sitio y el tipo.',
    },
    {
      tipo: 'precede',
      desde: 'cabecera',
      hacia: 'cuerpo',
      explicacion: 'La cabecera se gasta al compilar. Las copias del cuerpo se ejecutan después.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Lo que pasa con `masa`',
      pasos: [
        { pieza: 'cabecera/campos', texto: 'En la lista hay cuatro campos, y `masa` es el último.' },
        { pieza: 'cabecera/fijar', texto: 'La lista pasa a un array que no se va a liberar.' },
        { pieza: 'cabecera/template-for', texto: 'El compilador abre el cuarto bloque.' },
        { pieza: 'cabecera/m', texto: 'En él, `m` representa `masa`.' },
        { pieza: 'cuerpo/valor', texto: 'El empalme deja `p.masa`, que es un `double`.' },
        {
          pieza: 'cuerpo',
          texto:
            'Y se llama a la versión de `println` para un `double`. En los bloques de antes se llamó a otras.',
        },
      ],
    },
  ],
};

export default diseccion;
