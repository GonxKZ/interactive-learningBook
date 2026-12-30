import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const p0847 = (lugar: string) => ({ recurso: '07-paper-2021-azman-revzin-p0847r7-deducing-this', lugar });

const texto = `template <class Yo>
auto &&valor(this Yo &&yo) {
    return std::forward<Yo>(yo).dentro_;
}

std::move(caja).valor();
`;

const diseccion: Diseccion = {
  id: 'dis-objeto-explicito',
  titulo: 'Una función que ve su objeto',
  pregunta: '¿Por dónde entra el objeto, y qué se sabe de él al llegar a cada sitio?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una plantilla de función que recibe el objeto de la izquierda del punto, sea como sea, y devuelve una referencia a lo que lleva dentro, con el mismo permiso que tenía él.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 19 }],
    funcion: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 27 }],
    'funcion/vuelta': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 8 }],
    'funcion/objeto': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 26 }],
    'funcion/objeto/this': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 18 }],
    'funcion/objeto/tipo': [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 24 }],
    'funcion/objeto/nombre': [{ linea: 2, columna: 24, lineaFinal: 2, columnaFinal: 26 }],
    cuerpo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 41 }],
    'cuerpo/reenvio': [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 32 }],
    'cuerpo/miembro': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 40 }],
    llamada: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 24 }],
    'llamada/izquierda': [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 16 }],
    'llamada/argumentos': [{ linea: 6, columna: 22, lineaFinal: 6, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: 'El tipo que se deduce',
      categoria: 'norma',
      queEs: 'Un hueco que se rellena en cada llamada con el tipo del objeto.',
      porQue: 'Es lo que permite que una sola función valga por cuatro.',
      sinElla:
        'Hay que escribir el tipo, como en `this const Caja &yo`, y la función vale para un solo caso.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La función',
      categoria: 'norma',
      queEs: 'Una función miembro con el objeto a la vista.',
      porQue: 'Detrás de los paréntesis no hay `const` ni `&&`. Eso lo dice ahora el tipo del objeto.',
      cita: cpp23('§9.3.4.6, párr. 6'),
    },
    {
      id: 'funcion/vuelta',
      padre: 'funcion',
      nombre: 'Lo que devuelve',
      categoria: 'norma',
      queEs: 'Una referencia, y de qué clase se deduce de lo que hay detrás de `return`.',
      porQue: 'Con `auto` a secas se devolvería una copia del texto.',
    },
    {
      id: 'funcion/objeto',
      padre: 'funcion',
      nombre: 'El objeto',
      categoria: 'norma',
      queEs: 'El parámetro que recibe lo que hay a la izquierda del punto.',
      porQue: 'Es el que antes se pasaba sin que se viera.',
      termino: 'parametro-explicito-de-objeto',
      cita: cpp23('§9.3.4.6, párr. 7'),
    },
    {
      id: 'funcion/objeto/this',
      padre: 'funcion/objeto',
      nombre: 'La marca',
      categoria: 'norma',
      queEs: 'Dice que este parámetro es el objeto.',
      porQue: 'Solo se puede poner en el primero.',
      sinElla: 'Sería un parámetro corriente, y habría que pasarlo entre los paréntesis.',
      cita: cpp23('§9.3.4.6, párr. 6'),
    },
    {
      id: 'funcion/objeto/tipo',
      padre: 'funcion/objeto',
      nombre: 'Una referencia que acepta todo',
      categoria: 'norma',
      queEs: 'Con un hueco delante, `&&` se adapta. Sale `Caja &`, `const Caja &` o `Caja &&`.',
      porQue: 'Así se sabe si el objeto se puede cambiar y si está a punto de desaparecer.',
    },
    {
      id: 'funcion/objeto/nombre',
      padre: 'funcion/objeto',
      nombre: 'Cómo se llama aquí dentro',
      categoria: 'norma',
      queEs: 'Un nombre como el de cualquier parámetro. Muchos escriben `self`.',
      porQue: 'En el cuerpo no hay `this`, y todo lo del objeto se pide con este nombre.',
      cita: p0847('§4.2.4'),
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'Lo que hace',
      categoria: 'norma',
      queEs: 'Da el miembro, con el permiso que tenía el objeto.',
      porQue: 'Las cuatro funciones de antes tenían este mismo cuerpo, con un `std::move` en dos de ellas.',
    },
    {
      id: 'cuerpo/reenvio',
      padre: 'cuerpo',
      nombre: 'El objeto, tal como llegó',
      categoria: 'norma',
      queEs: 'Devuelve a `yo` la condición de «se está yendo», si la traía.',
      porQue: '`yo` tiene nombre, y una cosa con nombre no se vacía sola.',
      sinElla:
        'Con `yo.dentro_` a secas, de una caja que se va saldría una referencia corriente, y el texto se copiaría.',
    },
    {
      id: 'cuerpo/miembro',
      padre: 'cuerpo',
      nombre: 'El miembro, con su dueño',
      categoria: 'norma',
      queEs: 'Se busca en el tipo que haya salido en `Yo`.',
      porQue:
        'Si `Yo` es una clase que hereda y tiene otro `dentro_`, sale el de ella. Para evitarlo se escribe `.Caja::dentro_`.',
      cita: p0847('§4.2.5'),
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'norma',
      queEs: 'Se escribe como siempre.',
      porQue: 'Quien usa la clase no tiene por qué saber cómo está hecha la función.',
      cita: p0847('§4.3.1'),
    },
    {
      id: 'llamada/izquierda',
      padre: 'llamada',
      nombre: 'Lo que se le pasa',
      categoria: 'norma',
      queEs: 'Una caja de la que ya se puede llevar lo de dentro.',
      porQue: 'De aquí sale `Yo`. En esta llamada es `Caja`, y `yo` es una `Caja &&`.',
    },
    {
      id: 'llamada/argumentos',
      padre: 'llamada',
      nombre: 'Los paréntesis, vacíos',
      categoria: 'norma',
      queEs: 'Aquí van los demás argumentos, y no hay ninguno.',
      porQue: 'El objeto no se cuenta. `valor(caja)` no compila.',
    },
  ],
  fuentes: [cpp23('§9.3.4.6'), p0847('§4.2')],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'llamada/izquierda',
      hacia: 'funcion/objeto',
      explicacion: 'Lo que hay delante del punto es el valor de este parámetro.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/izquierda',
      hacia: 'hueco',
      explicacion: 'De su tipo, y de si se está yendo, sale `Yo`.',
    },
    {
      tipo: 'necesita',
      desde: 'funcion/objeto/tipo',
      hacia: 'hueco',
      explicacion:
        'Solo se adapta porque `Yo` se deduce. Con un tipo escrito, `&&` acepta nada más lo que se va.',
    },
    {
      tipo: 'controla',
      desde: 'funcion/objeto/this',
      hacia: 'llamada/argumentos',
      explicacion: 'Por esta palabra, el objeto no se escribe entre los paréntesis.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo/miembro',
      hacia: 'cuerpo/reenvio',
      explicacion: 'El miembro de algo que se va también se va.',
    },
    {
      tipo: 'alimenta',
      desde: 'funcion/objeto/nombre',
      hacia: 'cuerpo/reenvio',
      explicacion: 'Es lo único por lo que se llega al objeto.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuerpo',
      hacia: 'funcion/vuelta',
      explicacion: 'Lo que se devuelve decide el tipo de vuelta.',
    },
    {
      tipo: 'traduce',
      desde: 'llamada',
      hacia: 'funcion',
      explicacion: 'El compilador la convierte en una llamada con un argumento, el objeto.',
    },
  ],
  recorridos: [
    {
      id: 'una-caja-que-se-va',
      titulo: 'Una caja que se va',
      pasos: [
        { pieza: 'llamada/izquierda', texto: '`std::move` dice que la caja ya no hará falta.' },
        { pieza: 'hueco', texto: '`Yo` se rellena con `Caja`.' },
        { pieza: 'funcion/objeto', texto: '`yo` es una `Caja &&`.' },
        { pieza: 'cuerpo/reenvio', texto: 'Al usarla se conserva que se está yendo.' },
        { pieza: 'cuerpo/miembro', texto: 'El texto de dentro se va con ella.' },
        {
          pieza: 'funcion/vuelta',
          texto: 'Se devuelve un `std::string &&`, y quien lo recibe se lo puede llevar sin copiar.',
        },
      ],
    },
  ],
};

export default diseccion;
