import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const ABI = '06-2026-itanium-cxx-abi';

const texto = `int (Motor::*metodo)(double) const & noexcept = &Motor::girar;
int angulo = (motor.*metodo)(3.5);
`;

const diseccion: Diseccion = {
  id: 'dis-puntero-a-funcion-miembro',
  titulo: 'Un puntero a una función de una clase',
  pregunta: '¿Qué hay que decir para guardar una función de `Motor`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Metodo es un puntero a una función de Motor que recibe un double y devuelve un int. La función no cambia el motor, se puede llamar con cualquiera y promete no lanzar. Empieza señalando a girar, y se la llama con el objeto motor.',
  tramos: {
    devuelve: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    parentesis: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 21 }],
    'parentesis/clase': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 14 }],
    'parentesis/nombre': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 20 }],
    recibe: [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 29 }],
    promesas: [{ linea: 1, columna: 30, lineaFinal: 1, columnaFinal: 46 }],
    cual: [{ linea: 1, columna: 49, lineaFinal: 1, columnaFinal: 62 }],
    llamar: [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 29 }],
    argumento: [{ linea: 2, columna: 29, lineaFinal: 2, columnaFinal: 34 }],
  },
  piezas: [
    {
      id: 'devuelve',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función.',
      porQue: 'Es parte de su tipo.',
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Juntan el asterisco con el nombre.',
      porQue: 'Los paréntesis de los parámetros se agarran más que el asterisco.',
      sinElla: '`int Motor::*metodo(double)` sería una función que devuelve un puntero a un dato de `Motor`.',
      capitulo: 'declaradores',
    },
    {
      id: 'parentesis/clase',
      padre: 'parentesis',
      nombre: '`Motor::*`',
      categoria: 'norma',
      queEs: 'Un puntero a algo que está dentro de `Motor`.',
      porQue: 'Sin la clase no se sabría de qué objetos se puede usar.',
      sinElla: 'Sería un puntero a una función suelta.',
      termino: 'puntero-a-miembro',
      cita: { recurso: CPP23, lugar: '§9.3.4.4' },
    },
    {
      id: 'parentesis/nombre',
      padre: 'parentesis',
      nombre: '`metodo`',
      categoria: 'norma',
      queEs: 'La variable que se declara.',
      porQue: 'Guarda cuál de las funciones es. Se le puede asignar otra que tenga el mismo tipo.',
      sinElla: 'No habría nada que usar en la línea siguiente.',
    },
    {
      id: 'recibe',
      padre: null,
      nombre: '`(double)`',
      categoria: 'norma',
      queEs: 'Lo que recibe la función.',
      porQue: 'El objeto no sale en la lista, aunque también lo recibe.',
    },
    {
      id: 'promesas',
      padre: null,
      nombre: '`const & noexcept`',
      categoria: 'norma',
      queEs: 'Las tres palabras que lleva `girar` detrás de sus parámetros.',
      porQue: 'Las tres entran en su tipo, así que el puntero las repite.',
      sinElla: 'Sin `noexcept` también compilaría, porque se puede olvidar una promesa. Sin `const`, no.',
      detalle: [
        '`const` dice que no cambia el objeto.',
        '`&` solo dejaría llamarla con objetos que tienen nombre. Con `const` delante vale para todos, como una referencia `const`.',
      ],
      cita: { recurso: CPP23, lugar: '§9.3.4.6, párr. 12' },
    },
    {
      id: 'cual',
      padre: null,
      nombre: '`&Motor::girar`',
      categoria: 'norma',
      queEs: 'Cuál de las funciones.',
      porQue: 'Aquí el `&` y el nombre de la clase son obligatorios. `girar` a secas no vale.',
      cifras: [
        {
          nombre: 'Lo que ocupa',
          valor: '16 bytes',
          categoria: 'abi',
          matiz: 'en x86-64, el doble que un puntero',
          cita: { recurso: ABI, lugar: '§2.3.2' },
        },
      ],
      cita: { recurso: CPP23, lugar: '§7.6.2.2, párrs. 3 y 4' },
    },
    {
      id: 'llamar',
      padre: null,
      nombre: '`(motor.*metodo)`',
      categoria: 'norma',
      queEs: 'Junta un objeto con la función guardada.',
      porQue: 'El puntero dice cuál y el objeto dice con quién.',
      sinElla: 'No habría ningún objeto que girar.',
      detalle: ['Con un puntero al objeto se escribe `(puntero->*metodo)`.'],
      cita: { recurso: CPP23, lugar: '§7.6.4' },
    },
    {
      id: 'argumento',
      padre: null,
      nombre: '`(3.5)`',
      categoria: 'norma',
      queEs: 'El argumento.',
      porQue: 'La llamada es lo último que se hace, y por eso lo de antes va entre paréntesis.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'cual', hacia: 'parentesis/nombre', explicacion: 'Le da su primer valor.' },
    {
      tipo: 'describe',
      desde: 'devuelve',
      hacia: 'parentesis/clase',
      explicacion: 'Dice qué da la función a la que lleva.',
    },
    { tipo: 'describe', desde: 'recibe', hacia: 'parentesis/clase', explicacion: 'Dice qué recibe.' },
    {
      tipo: 'describe',
      desde: 'promesas',
      hacia: 'parentesis/clase',
      explicacion: 'Dice con qué objetos se puede y qué promete.',
    },
    {
      tipo: 'necesita',
      desde: 'llamar',
      hacia: 'parentesis/nombre',
      explicacion: 'Usa la función guardada ahí.',
    },
    {
      tipo: 'alimenta',
      desde: 'argumento',
      hacia: 'llamar',
      explicacion: 'Es lo que recibe la función elegida.',
    },
  ],
  recorridos: [
    {
      id: 'de-dentro-afuera',
      titulo: 'Leerlo empezando por el nombre',
      pasos: [
        { pieza: 'parentesis/nombre', texto: '`metodo` es…' },
        { pieza: 'parentesis/clase', texto: '…un puntero a algo de `Motor`…' },
        { pieza: 'recibe', texto: '…que es una función y recibe un `double`…' },
        { pieza: 'promesas', texto: '…no cambia el motor, vale con cualquiera y no lanza…' },
        { pieza: 'devuelve', texto: '…y devuelve un `int`.' },
      ],
    },
    {
      id: 'usarlo',
      titulo: 'Usarlo',
      pasos: [
        { pieza: 'cual', texto: 'Se elige la función sin ningún objeto delante.' },
        { pieza: 'llamar', texto: 'Después se pone el objeto.' },
        { pieza: 'argumento', texto: 'Y se llama.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§7.6.4 y §9.3.4.4' },
    { recurso: ABI, lugar: '§2.3.2' },
  ],
};

export default diseccion;
