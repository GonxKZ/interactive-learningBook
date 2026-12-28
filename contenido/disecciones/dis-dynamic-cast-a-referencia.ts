import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `Nodo& nodo = uno;
try {
    dynamic_cast<Celda&>(nodo).guardado = 3;
} catch (const std::bad_cast& error) {
    std::puts(error.what());
}
`;

const diseccion: Diseccion = {
  id: 'dis-dynamic-cast-a-referencia',
  titulo: 'Una conversión que puede fallar',
  pregunta: '¿Qué se comprueba, cuándo, y qué pasa si no se puede?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Trata este nodo como una celda y pon un 3 en lo que guarda. Si resulta que no lo es, no toques nada y escribe qué ha pasado.',
  tramos: {
    origen: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 18 }],
    'origen/tipo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    conversion: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 31 }],
    'conversion/operador': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 17 }],
    'conversion/destino': [{ linea: 3, columna: 18, lineaFinal: 3, columnaFinal: 24 }],
    'conversion/objeto': [{ linea: 3, columna: 26, lineaFinal: 3, columnaFinal: 30 }],
    uso: [{ linea: 3, columna: 31, lineaFinal: 3, columnaFinal: 45 }],
    fallo: [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 37 }],
    'fallo/excepcion': [{ linea: 4, columna: 16, lineaFinal: 4, columnaFinal: 29 }],
  },
  piezas: [
    {
      id: 'origen',
      padre: null,
      nombre: 'Un nodo cualquiera',
      categoria: 'norma',
      queEs: 'Una referencia a algo que por lo menos es un nodo.',
      porQue: 'Aquí se ve que es `uno`, un `Numero`. En una función que lo reciba no se vería.',
    },
    {
      id: 'origen/tipo',
      padre: 'origen',
      nombre: 'El tipo de partida',
      categoria: 'norma',
      queEs: 'Una clase con alguna función virtual.',
      porQue: 'A través de su tabla se llega a la ficha del objeto.',
      sinElla: 'Sin ninguna virtual no hay tabla, y la conversión hacia abajo no compila.',
      termino: 'vtable',
      cita: cpp23('§7.6.1.7, párr. 5'),
    },
    {
      id: 'conversion',
      padre: null,
      nombre: 'La conversión',
      categoria: 'norma',
      queEs: 'Una pregunta y una conversión en la misma expresión.',
      porQue: 'Lo que devuelve es la celda, ya con la dirección corregida.',
      termino: 'rtti',
    },
    {
      id: 'conversion/operador',
      padre: 'conversion',
      nombre: '`dynamic_cast`',
      categoria: 'norma',
      queEs: 'Convierte después de comprobar, con el programa en marcha, que el objeto lo permite.',
      porQue: 'Al compilar solo se sabe que es un nodo.',
      sinElla:
        'Con `static_cast` compilaría igual, sin comprobar nada, y se escribiría un 3 fuera del número.',
      cita: cpp23('§7.6.1.7, párr. 8'),
    },
    {
      id: 'conversion/destino',
      padre: 'conversion',
      nombre: 'A qué se quiere llegar',
      categoria: 'norma',
      queEs: 'Una referencia a la clase que se busca.',
      porQue: 'Con `&` el fallo es una excepción. Con `*` sería un puntero nulo.',
      cita: cpp23('§7.6.1.7, párr. 9'),
    },
    {
      id: 'conversion/objeto',
      padre: 'conversion',
      nombre: 'El objeto por el que se pregunta',
      categoria: 'norma',
      queEs: 'El nodo de la primera línea.',
      porQue: 'La respuesta depende de lo que haya detrás, y puede cambiar cada vez.',
    },
    {
      id: 'uso',
      padre: null,
      nombre: 'Lo que se quería hacer',
      categoria: 'norma',
      queEs: 'Cambiar un miembro que solo tienen las celdas.',
      porQue: 'Si la conversión falla, no se llega aquí.',
    },
    {
      id: 'fallo',
      padre: null,
      nombre: 'Si no era una celda',
      categoria: 'norma',
      queEs: 'Recoge la excepción y sigue.',
      porQue: 'Si nadie la recogiera, el programa se acabaría.',
    },
    {
      id: 'fallo/excepcion',
      padre: 'fallo',
      nombre: '`std::bad_cast`',
      categoria: 'norma',
      queEs: 'Lo que se lanza cuando una conversión a referencia falla.',
      porQue: 'No hay ninguna referencia que quiera decir «nada», así que hay que salir por otro lado.',
      cita: cpp23('§17.7.4'),
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'origen', hacia: 'conversion/objeto', explicacion: 'Es el mismo nodo.' },
    {
      tipo: 'necesita',
      desde: 'conversion/operador',
      hacia: 'origen/tipo',
      explicacion: 'Sin una tabla no tiene por dónde empezar.',
    },
    {
      tipo: 'controla',
      desde: 'conversion/destino',
      hacia: 'fallo/excepcion',
      explicacion: 'Que sea una referencia decide que el fallo sea una excepción.',
    },
    { tipo: 'precede', desde: 'conversion', hacia: 'uso', explicacion: 'Primero se comprueba.' },
    { tipo: 'alimenta', desde: 'conversion', hacia: 'uso', explicacion: 'Le da la celda.' },
    {
      tipo: 'compite',
      desde: 'fallo',
      hacia: 'uso',
      explicacion: 'Se ejecuta uno o el otro.',
    },
  ],
  recorridos: [
    {
      id: 'preguntar',
      titulo: 'Preguntar y convertir',
      pasos: [
        { pieza: 'conversion/objeto', texto: 'Se va a la tabla del objeto y de ahí a la ficha de su clase.' },
        { pieza: 'conversion/destino', texto: 'Se busca una `Celda` en ella y en sus bases.' },
        { pieza: 'uso', texto: 'Si está, se sigue con la dirección corregida.' },
        { pieza: 'fallo/excepcion', texto: 'Este era un `Numero`. No está, y se acaba aquí.' },
      ],
    },
  ],
  fuentes: [cpp23('§7.6.1.7 y §17.7.4')],
};

export default diseccion;
