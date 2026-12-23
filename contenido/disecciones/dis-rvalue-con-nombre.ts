import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `void guardar(std::string&& texto) {
    lista.push_back(texto);
    lista.push_back(std::move(texto));
}
`;

const diseccion: Diseccion = {
  id: 'dis-rvalue-con-nombre',
  titulo: 'Una `T&&` con nombre',
  pregunta: '¿Por qué una línea copia y la otra no, si las dos meten el mismo texto en la lista?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Recibe un texto que nadie más va a usar, mete una copia suya en la lista y después el propio texto.',
  tramos: {
    firma: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 34 }],
    'firma/tipo': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 27 }],
    'firma/nombre': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 33 }],
    copia: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 28 }],
    'copia/nombre': [{ linea: 2, columna: 21, lineaFinal: 2, columnaFinal: 26 }],
    mueve: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 39 }],
    'mueve/permiso': [{ linea: 3, columna: 21, lineaFinal: 3, columnaFinal: 37 }],
    'mueve/nombre': [{ linea: 3, columna: 31, lineaFinal: 3, columnaFinal: 36 }],
  },
  piezas: [
    {
      id: 'firma',
      padre: null,
      nombre: 'La función',
      categoria: 'norma',
      queEs: 'Una función que quiere quedarse con lo que le den.',
      porQue: 'Con esta firma no se la puede llamar por descuido con una variable que se vaya a usar luego.',
    },
    {
      id: 'firma/tipo',
      padre: 'firma',
      nombre: '`std::string&&`',
      categoria: 'norma',
      queEs: 'El tipo con que se declara el parámetro.',
      porQue: 'Decide qué se puede pasar. Solo admite rvalues.',
      sinElla: 'Con `const std::string&` admitiría cualquier texto, y no habría permiso para vaciarlo.',
      termino: 'rvalue',
      cita: cpp23('§9.4.4, párr. 5'),
    },
    {
      id: 'firma/nombre',
      padre: 'firma',
      nombre: 'El nombre',
      categoria: 'norma',
      queEs: 'Dentro de la función, el texto se llama `texto`.',
      porQue: 'Con un nombre se puede usar varias veces, y aquí se usa dos.',
      sinElla: 'La función recibiría el texto y no tendría cómo hablar de él.',
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'La primera vez',
      categoria: 'norma',
      queEs: 'Mete en la lista una copia.',
      porQue: 'El texto hace falta en la línea siguiente, así que copiarlo es lo correcto.',
    },
    {
      id: 'copia/nombre',
      padre: 'copia',
      nombre: '`texto`, a secas',
      categoria: 'norma',
      queEs: 'Una expresión de tipo `std::string`, y un lvalue.',
      porQue:
        'Es el nombre de una variable. El `&&` de la firma decía qué se podía pasar, y no cuenta para esto.',
      termino: 'lvalue',
      cita: cpp23('§7.5.4.2, párr. 3'),
    },
    {
      id: 'mueve',
      padre: null,
      nombre: 'La segunda vez',
      categoria: 'norma',
      queEs: 'Mete el propio texto, sin copiarlo.',
      porQue: 'Es la última línea que lo usa. Después de ella, `texto` se queda con lo que le hayan dejado.',
    },
    {
      id: 'mueve/permiso',
      padre: 'mueve',
      nombre: '`std::move(texto)`',
      categoria: 'norma',
      queEs: 'Una expresión del mismo tipo, que designa el mismo objeto, y es un xvalue.',
      porQue: 'Con ella `push_back` elige la versión que se queda con el texto.',
      sinElla:
        'Habría dos copias, y el texto que se ofreció se quedaría como estaba, sin que nadie lo aprovechara.',
      termino: 'xvalue',
      cita: cpp23('§7.2.1, párr. 4'),
    },
    {
      id: 'mueve/nombre',
      padre: 'mueve',
      nombre: '`texto`, dentro',
      categoria: 'norma',
      queEs: 'El mismo lvalue de la línea de arriba.',
      porQue: '`std::move` recibe un lvalue y devuelve un xvalue. No cambia nada más.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'firma/tipo',
      hacia: 'firma',
      explicacion: 'Dice con qué se la puede llamar.',
    },
    {
      tipo: 'describe',
      desde: 'firma/nombre',
      hacia: 'copia/nombre',
      explicacion: 'Es la variable que se nombra ahí.',
    },
    {
      tipo: 'equivale',
      desde: 'copia/nombre',
      hacia: 'mueve/nombre',
      explicacion: 'Las dos veces es la misma expresión, con la misma categoría.',
    },
    {
      tipo: 'controla',
      desde: 'copia/nombre',
      hacia: 'copia',
      explicacion: 'Al ser un lvalue se elige `push_back(const T&)`, que copia.',
    },
    {
      tipo: 'transforma',
      desde: 'mueve/permiso',
      hacia: 'mueve/nombre',
      explicacion: 'De un lvalue hace un xvalue que designa el mismo objeto.',
    },
    {
      tipo: 'controla',
      desde: 'mueve/permiso',
      hacia: 'mueve',
      explicacion: 'Al ser un rvalue se elige `push_back(T&&)`, que se queda con el texto.',
    },
    {
      tipo: 'precede',
      desde: 'copia',
      hacia: 'mueve',
      explicacion: 'Al revés, la copia sería la de un texto ya vaciado.',
    },
  ],
  recorridos: [
    {
      id: 'dos-usos',
      titulo: 'El mismo nombre, dos veces',
      pasos: [
        {
          pieza: 'firma/tipo',
          texto: 'Quien llama tiene que dar un rvalue. Aquí se acaba el trabajo del `&&`.',
        },
        { pieza: 'firma/nombre', texto: 'Al entrar, el texto recibe un nombre.' },
        { pieza: 'copia/nombre', texto: 'Al nombrarlo sale un lvalue, y `push_back` copia.' },
        { pieza: 'mueve/nombre', texto: 'Al nombrarlo otra vez, sale otra vez un lvalue.' },
        {
          pieza: 'mueve/permiso',
          texto: '`std::move` lo convierte en un xvalue, y `push_back` se lo queda.',
        },
      ],
    },
  ],
  fuentes: [cpp23('§7.2.1, §7.5.4.2 y §9.4.4'), cpp23('§24.3.11.1')],
};

export default diseccion;
