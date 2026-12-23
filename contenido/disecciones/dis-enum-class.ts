import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `enum class Color : std::uint8_t { Rojo, Verde = 4, Azul };
Color c = Color::Azul;
`;

const diseccion: Diseccion = {
  id: 'dis-enum-class',
  titulo: 'Una enumeración que no se mezcla con enteros',
  pregunta: '¿Qué añade cada palabra a un `enum` de C?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Color es una enumeración con ámbito que se guarda en un byte sin signo. Rojo vale cero, verde cuatro y azul cinco. C es un Color y vale azul.',
  tramos: {
    tipo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 17 }],
    'tipo/class': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 11 }],
    subyacente: [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 32 }],
    lista: [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 58 }],
    'lista/verde': [{ linea: 1, columna: 41, lineaFinal: 1, columnaFinal: 50 }],
    'lista/azul': [{ linea: 1, columna: 52, lineaFinal: 1, columnaFinal: 56 }],
    uso: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 22 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: '`enum class Color`',
      categoria: 'norma',
      queEs: 'Crea un tipo cuyos valores tienen nombre.',
      porQue: 'Una función que recibe un `Color` no acepta un 2, y quien la llama escribe `Color::Verde`.',
      cita: { recurso: N4950, lugar: '§9.7.1, párrs. 2 y 5' },
    },
    {
      id: 'tipo/class',
      padre: 'tipo',
      nombre: '`class`',
      categoria: 'norma',
      queEs: 'La hace con ámbito. Los nombres quedan dentro de `Color`, y no se convierte sola en entero.',
      porQue: '`enum struct` significa lo mismo. No crea ninguna clase.',
      sinElla: '`Rojo` sería un nombre suelto y `c + 1` compilaría.',
      cita: { recurso: N4950, lugar: '§9.7.1, párrs. 2 y 11' },
    },
    {
      id: 'subyacente',
      padre: null,
      nombre: '`: std::uint8_t`',
      categoria: 'norma',
      queEs: 'El tipo entero en el que se guarda.',
      porQue: 'Con tres valores sobra con un byte, y así se sabe cuánto ocupa en un archivo.',
      sinElla: 'Sería un `int`, cuatro bytes.',
      cita: { recurso: N4950, lugar: '§9.7.1, párr. 5' },
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista',
      categoria: 'norma',
      queEs: 'Los nombres que tiene el tipo, con su número. El primero vale 0 si no se dice otra cosa.',
      porQue: 'Con ella, el compilador puede avisar de que en un `switch` falta un caso.',
    },
    {
      id: 'lista/verde',
      padre: 'lista',
      nombre: '`Verde = 4`',
      categoria: 'norma',
      queEs: 'Un número elegido a mano.',
      porQue: 'Hace falta cuando el número ya lo ha decidido otro, como el formato de un archivo.',
    },
    {
      id: 'lista/azul',
      padre: 'lista',
      nombre: '`Azul`',
      categoria: 'norma',
      queEs: 'Vale 5, uno más que el anterior.',
      porQue: 'Los que no llevan número siguen contando desde el último.',
      sinElla: 'El 5 seguiría siendo un valor posible, y no habría ningún nombre para él.',
      cita: { recurso: N4950, lugar: '§9.7.1, párr. 2' },
    },
    {
      id: 'uso',
      padre: null,
      nombre: '`Color::Azul`',
      categoria: 'norma',
      queEs: 'El valor, con su tipo delante.',
      porQue: 'Puede haber otro `Azul` en otra enumeración del mismo archivo sin que choquen.',
      sinElla: '`Azul` solo no compila, salvo que antes se escriba `using enum Color;`.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'tipo/class', hacia: 'uso', explicacion: 'Obliga a poner `Color::` delante.' },
    {
      tipo: 'controla',
      desde: 'subyacente',
      hacia: 'lista',
      explicacion: 'Dice qué números caben, de 0 a 255.',
    },
    {
      tipo: 'precede',
      desde: 'lista/verde',
      hacia: 'lista/azul',
      explicacion: 'El siguiente cuenta desde él.',
    },
    { tipo: 'necesita', desde: 'uso', hacia: 'lista/azul', explicacion: 'Es el nombre que se usa.' },
    { tipo: 'alimenta', desde: 'lista', hacia: 'tipo', explicacion: 'Son sus valores con nombre.' },
  ],
  recorridos: [
    {
      id: 'que-numero-guarda',
      titulo: 'Qué número hay en `c`',
      pasos: [
        { pieza: 'lista', texto: 'Se empieza a contar en 0 con `Rojo`.' },
        { pieza: 'lista/verde', texto: 'Aquí se salta a 4.' },
        { pieza: 'lista/azul', texto: 'El siguiente es el 5.' },
        { pieza: 'uso', texto: '`c` guarda ese 5.' },
        { pieza: 'subyacente', texto: 'En un solo byte.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.7.1' }],
};

export default diseccion;
