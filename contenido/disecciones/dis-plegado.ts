import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `return (0 + ... + precios);
`;

const diseccion: Diseccion = {
  id: 'dis-plegado',
  titulo: 'Sumar un paquete',
  pregunta: '¿En qué orden se suman, y qué hace el cero?',
  gramatica: 'cpp',
  texto,
  seLee: 'Empezando por cero, suma cada uno de los precios, de izquierda a derecha.',
  tramos: {
    parentesis: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 27 }],
    inicial: [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 10 }],
    operador: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 12 }],
    puntos: [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 16 }],
    paquete: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 26 }],
  },
  piezas: [
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Son parte del plegado.',
      porQue: 'Sin ellos, los tres puntos no significan nada ahí.',
      sinElla: '`return 0 + ... + precios;` no compila.',
      termino: 'expresion-de-plegado',
      cita: { recurso: CPP23, lugar: '§7.5.6, párr. 1' },
    },
    {
      id: 'inicial',
      padre: 'parentesis',
      nombre: '`0`',
      categoria: 'norma',
      queEs: 'El valor por el que se empieza.',
      porQue: 'Con él, el plegado vale algo aunque no llegue ningún precio.',
      sinElla: '`(... + precios)` no compila si el paquete está vacío.',
      detalle: ['Es un `int`. Si los precios son `double`, la suma pasa a `double` con el primero.'],
      cita: { recurso: CPP23, lugar: '§13.7.4, párr. 10' },
    },
    {
      id: 'operador',
      padre: 'parentesis',
      nombre: '`+`',
      categoria: 'norma',
      queEs: 'Lo que se pone entre cada dos.',
      porQue:
        'Puede ser casi cualquier operador de dos operandos, y también la coma. Aquí aparece dos veces, y las dos tienen que ser el mismo.',
      cita: { recurso: CPP23, lugar: '§7.5.6, párrs. 1 y 3' },
    },
    {
      id: 'puntos',
      padre: 'parentesis',
      nombre: '`...`',
      categoria: 'norma',
      queEs: 'El sitio donde van todos los demás.',
      porQue: 'Están a la izquierda del paquete, y por eso se junta empezando por la izquierda.',
      sinElla: '`0 + precios` no compila, porque `precios` son varios.',
      detalle: ['Con `(precios + ... + 0)` se empezaría por la derecha.'],
    },
    {
      id: 'paquete',
      padre: 'parentesis',
      nombre: '`precios`',
      categoria: 'norma',
      queEs: 'El paquete.',
      porQue:
        'Se repite una vez por elemento. En su lugar puede haber algo más largo, como `(2 * precios)`, con sus paréntesis.',
      termino: 'paquete-de-parametros',
      cita: { recurso: CPP23, lugar: '§13.7.4, párr. 5.12' },
    },
  ],
  relaciones: [
    { tipo: 'precede', desde: 'inicial', hacia: 'operador', explicacion: 'Es el primer operando.' },
    { tipo: 'controla', desde: 'puntos', hacia: 'paquete', explicacion: 'Dicen por qué lado se empieza.' },
    { tipo: 'transforma', desde: 'operador', hacia: 'paquete', explicacion: 'Va entre cada dos elementos.' },
  ],
  recorridos: [
    {
      id: 'con-tres',
      titulo: 'Con 3, 4 y 5',
      pasos: [
        { pieza: 'inicial', texto: 'Se empieza por 0.' },
        { pieza: 'operador', texto: '`0 + 3`, y a eso se le suma 4, y a eso 5.' },
        { pieza: 'puntos', texto: 'Lo que escribe el compilador es `((0 + 3) + 4) + 5`.' },
        { pieza: 'parentesis', texto: 'Devuelve 12.' },
      ],
    },
    {
      id: 'con-ninguno',
      titulo: 'Sin ningún precio',
      pasos: [
        { pieza: 'paquete', texto: 'No hay nada que repetir.' },
        { pieza: 'inicial', texto: 'Queda el 0, y eso devuelve.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.5.6 y §13.7.4, párr. 10' }],
};

export default diseccion;
