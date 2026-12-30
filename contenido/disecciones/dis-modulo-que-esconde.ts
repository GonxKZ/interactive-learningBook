import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PARNAS = '05-1972-parnas-criteria-decomposing-systems-into-modules';

const texto = `class Lineas {
public:
    void empezar_linea();
    void poner(std::string_view palabra);  // al final de la última línea

    int cuantas() const;
    int palabras(int linea) const;
    std::string_view palabra(int linea, int i) const;

private:
    std::string letras;
    std::vector<int> principios;  // en qué letra empieza cada palabra
    std::vector<int> primeras;    // con qué palabra empieza cada línea
};
`;

const diseccion: Diseccion = {
  id: 'dis-modulo-que-esconde',
  titulo: 'Un módulo que guarda líneas y no cuenta cómo',
  pregunta: '¿Qué puede cambiar aquí dentro sin que se entere nadie?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una clase a la que se le van dando palabras, línea a línea, y a la que después se le pregunta qué palabra hay en cada sitio. Dentro guarda las letras seguidas y dos listas de números para encontrarlas.',
  tramos: {
    guardar: [{ linea: 3, columna: 5, lineaFinal: 4, columnaFinal: 42 }],
    'guardar/empezar': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 26 }],
    'guardar/poner': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 42 }],
    preguntar: [{ linea: 6, columna: 5, lineaFinal: 8, columnaFinal: 54 }],
    'preguntar/cuentas': [
      { linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 25 },
      { linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 35 },
    ],
    'preguntar/palabra': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 54 }],
    'preguntar/palabra/vista': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 21 }],
    'preguntar/palabra/numeros': [{ linea: 8, columna: 30, lineaFinal: 8, columnaFinal: 46 }],
    'preguntar/const': [
      { linea: 6, columna: 19, lineaFinal: 6, columnaFinal: 24 },
      { linea: 7, columna: 29, lineaFinal: 7, columnaFinal: 34 },
      { linea: 8, columna: 48, lineaFinal: 8, columnaFinal: 53 },
    ],
    secreto: [{ linea: 10, columna: 1, lineaFinal: 13, columnaFinal: 31 }],
    'secreto/letras': [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 24 }],
    'secreto/principios': [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 33 }],
    'secreto/primeras': [{ linea: 13, columna: 5, lineaFinal: 13, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'guardar',
      padre: null,
      nombre: 'Lo que se le da',
      categoria: 'ilustracion',
      queEs: 'Dos funciones que hacen crecer el texto. Una abre una línea y la otra le añade una palabra.',
      porQue:
        'Quien lee el archivo sabe dónde acaba cada línea, y no tiene por qué saber adónde van las letras.',
      cita: { recurso: PARNAS, lugar: 'p. 2' },
    },
    {
      id: 'guardar/empezar',
      padre: 'guardar',
      nombre: '`empezar_linea`',
      categoria: 'ilustracion',
      queEs: 'Dice que las palabras que vengan ya son de otra línea.',
      porQue:
        'Si la línea nueva fuera un salto de línea dentro de las palabras, el formato del archivo se habría colado hasta aquí.',
      sinElla: 'El texto entero sería una sola línea.',
    },
    {
      id: 'guardar/poner',
      padre: 'guardar',
      nombre: '`poner`',
      categoria: 'ilustracion',
      queEs: 'Añade una palabra al final de la última línea.',
      porQue: 'Solo se puede añadir al final, y eso deja sitio para guardar las letras seguidas.',
      detalle: [
        'No hay manera de cambiar una palabra ya puesta. Parnas sí tenía una función para borrar líneas y otra para borrar palabras. Cada cosa que se promete es una que después no se puede quitar.',
      ],
      cita: { recurso: PARNAS, lugar: 'p. 2' },
    },
    {
      id: 'preguntar',
      padre: null,
      nombre: 'Lo que contesta',
      categoria: 'ilustracion',
      queEs: 'Cuántas líneas hay, cuántas palabras tiene una y cuál es la palabra de un sitio.',
      porQue: 'Con esas tres preguntas se puede hacer el índice entero.',
      sinElla:
        'Los demás módulos tendrían que ir a mirar las letras por su cuenta, como en la otra división.',
    },
    {
      id: 'preguntar/cuentas',
      padre: 'preguntar',
      nombre: 'Las dos cuentas',
      categoria: 'ilustracion',
      queEs: 'El número de líneas y el número de palabras de una línea.',
      porQue: 'Hacen falta para saber cuándo parar un bucle.',
      detalle: [
        'En la otra división se sacaban restando dos casillas de un array que tenía una de más al final. Aquí nadie sabe que esa casilla existía, y de hecho ya no está.',
      ],
    },
    {
      id: 'preguntar/palabra',
      padre: 'preguntar',
      nombre: '`palabra`',
      categoria: 'ilustracion',
      queEs: 'Da la palabra que ocupa un sitio de una línea.',
      porQue: 'Es la pregunta que hacen los otros módulos, cada uno para una cosa distinta.',
      detalle: [
        'Quien ordena la llama para comparar, y quien escribe, para imprimir. Ninguno sabe si la respuesta estaba guardada o se acaba de montar.',
      ],
    },
    {
      id: 'preguntar/palabra/vista',
      padre: 'preguntar/palabra',
      nombre: '`std::string_view`',
      categoria: 'norma',
      queEs: 'Una dirección y un largo. La palabra no se copia.',
      porQue: 'Se piden miles de palabras para compararlas, y copiar cada una sería tirar el trabajo.',
      detalle: [
        'Aquí se escapa parte del secreto. Una vista solo puede señalar letras que estén seguidas en la memoria, así que la clase ha prometido que lo están. También ha prometido que seguirán ahí mientras alguien use la vista.',
      ],
      sinElla: 'Con `std::string` el secreto quedaría entero, y cada pregunta costaría una copia.',
      cita: { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§23.3.3.1' },
    },
    {
      id: 'preguntar/palabra/numeros',
      padre: 'preguntar/palabra',
      nombre: 'La línea y el sitio',
      categoria: 'ilustracion',
      queEs: 'Dos números que tienen sentido para quien pregunta. La tercera palabra de la segunda línea.',
      porQue:
        'Si se preguntara por la posición de la primera letra, quien pregunta tendría que saber cómo están puestas.',
      sinElla: 'La función existiría y no escondería nada.',
    },
    {
      id: 'preguntar/const',
      padre: 'preguntar',
      nombre: 'Los `const`',
      categoria: 'norma',
      queEs: 'Dicen que preguntar no cambia las líneas.',
      porQue: 'Así quien recibe una `const Lineas&` puede leer y no puede añadir.',
      detalle: [
        'También es una promesa. Si un día la clase quisiera ir guardando respuestas ya calculadas, tendría que marcarlas como `mutable`.',
      ],
    },
    {
      id: 'secreto',
      padre: null,
      nombre: 'El secreto',
      categoria: 'ilustracion',
      queEs: 'Cómo se guardan las palabras. Es la decisión que tomó este módulo y que no sabe nadie más.',
      porQue:
        'De los cinco cambios que apuntó Parnas, dos caen aquí, y los dos se hacen sin salir de esta clase.',
      detalle: [
        'En C++ estas tres líneas están en la cabecera, porque el compilador necesita saber cuánto ocupa la clase. Si cambian, los demás archivos no se tocan pero sí se vuelven a compilar.',
      ],
      sinElla: 'La clase no tendría dónde guardar lo que se le da.',
      cita: { recurso: PARNAS, lugar: 'p. 3' },
    },
    {
      id: 'secreto/letras',
      padre: 'secreto',
      nombre: '`letras`',
      categoria: 'ilustracion',
      queEs: 'Todas las palabras, una detrás de otra y sin espacios.',
      porQue: 'Una sola petición de memoria grande en lugar de una por palabra.',
      detalle: ['Con los tres títulos vale `elrelojdelsistemalamemoriadelrelojunsistemaenlamemoria`.'],
    },
    {
      id: 'secreto/principios',
      padre: 'secreto',
      nombre: '`principios`',
      categoria: 'ilustracion',
      queEs: 'En qué letra empieza cada palabra. La primera, en la 0, y la segunda, en la 2.',
      porQue: 'En `letras` no hay espacios que separen unas de otras.',
      sinElla: 'No se sabría dónde acaba cada palabra.',
    },
    {
      id: 'secreto/primeras',
      padre: 'secreto',
      nombre: '`primeras`',
      categoria: 'ilustracion',
      queEs: 'Con qué palabra empieza cada línea. Con los tres títulos, 0, 4 y 8.',
      porQue: 'Convierte «la segunda línea» en un número de palabra con una sola lectura.',
      sinElla: 'Los títulos estarían pegados, y no se sabría dónde empieza cada uno.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'preguntar/palabra',
      hacia: 'secreto/primeras',
      explicacion: 'Busca primero con qué palabra empieza la línea.',
    },
    {
      tipo: 'necesita',
      desde: 'preguntar/palabra',
      hacia: 'secreto/principios',
      explicacion: 'Después mira en qué letra empieza esa palabra y en cuál la siguiente.',
    },
    {
      tipo: 'describe',
      desde: 'preguntar/palabra/vista',
      hacia: 'secreto/letras',
      explicacion: 'Señala un trozo de estas letras. Es el único hilo que va del secreto hacia fuera.',
    },
    {
      tipo: 'alimenta',
      desde: 'guardar/poner',
      hacia: 'secreto/letras',
      explicacion: 'Copia la palabra al final.',
    },
    {
      tipo: 'alimenta',
      desde: 'guardar/empezar',
      hacia: 'secreto/primeras',
      explicacion: 'Apunta por qué palabra va, que será la primera de la línea nueva.',
    },
    {
      tipo: 'necesita',
      desde: 'preguntar/cuentas',
      hacia: 'secreto/primeras',
      explicacion: 'Las líneas son las casillas que tiene, y las palabras de una, la resta de dos seguidas.',
    },
    {
      tipo: 'traduce',
      desde: 'preguntar/palabra/numeros',
      hacia: 'secreto/primeras',
      explicacion: 'La línea y el sitio se convierten aquí en un número de palabra.',
    },
    {
      tipo: 'protege',
      desde: 'preguntar/const',
      hacia: 'secreto',
      explicacion: 'El compilador no deja que estas funciones cambien nada de lo que hay dentro.',
    },
  ],
  recorridos: [
    {
      id: 'otra-manera-de-guardar',
      titulo: 'Guardar cada palabra una sola vez',
      pasos: [
        {
          pieza: 'secreto',
          texto:
            'Se cambian dos de las tres líneas de abajo. Ahora hay una lista de palabras distintas y otra que dice cuál toca.',
        },
        { pieza: 'guardar/poner', texto: '`poner` busca la palabra en la lista antes de añadirla.' },
        {
          pieza: 'preguntar/palabra',
          texto: '`palabra` mira en la lista. Quien pregunta recibe las mismas letras que antes.',
        },
        {
          pieza: 'preguntar/palabra/vista',
          texto: 'La vista sigue valiendo, porque cada palabra de la lista tiene sus letras seguidas.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: PARNAS, lugar: 'p. 2 a 4' }],
};

export default diseccion;
