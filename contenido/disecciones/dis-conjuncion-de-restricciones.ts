import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
concept Corto = Numero<T> && (sizeof(T) <= 4);
`;

const diseccion: Diseccion = {
  id: 'dis-conjuncion-de-restricciones',
  titulo: 'Dónde se parte una condición',
  pregunta: '¿Cuántas piezas quedan cuando ya no se puede desmontar más?',
  gramatica: 'cpp',
  texto,
  seLee: 'Un tipo T es Corto si es un Numero y además ocupa cuatro bytes o menos.',
  tramos: {
    nombre: [{ linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 14 }],
    numero: [{ linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 26 }],
    y: [{ linea: 2, columna: 27, lineaFinal: 2, columnaFinal: 29 }],
    parentesis: [{ linea: 2, columna: 30, lineaFinal: 2, columnaFinal: 46 }],
    'parentesis/tamano': [{ linea: 2, columna: 31, lineaFinal: 2, columnaFinal: 45 }],
  },
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: '`Corto`',
      categoria: 'norma',
      queEs: 'El nombre de toda la condición.',
      porQue:
        'Quien la use con este nombre llega a esta línea. Por eso dos funciones que piden `Corto` piden lo mismo.',
      sinElla: 'Cada función tendría que escribir la condición, y serían condiciones distintas.',
      termino: 'concepto',
      cita: { recurso: N4950, lugar: '§13.7.9, párr. 2' },
    },
    {
      id: 'numero',
      padre: null,
      nombre: '`Numero<T>`',
      categoria: 'norma',
      queEs: 'Otro concepto.',
      porQue:
        'No es una pieza final. En su lugar se pone su definición, que trae dos átomos unidos por un `||`.',
      cita: { recurso: N4950, lugar: '§13.5.4, párr. 1.4' },
    },
    {
      id: 'y',
      padre: null,
      nombre: '`&&`',
      categoria: 'norma',
      queEs: 'Una unión.',
      porQue:
        'Parte la condición en dos trozos que se comparan por separado. Primero se mira el de la izquierda.',
      sinElla: 'Con `std::conjunction_v` todo sería un solo trozo.',
      cita: { recurso: N4950, lugar: '§13.5.4, párr. 1.3' },
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Agrupan para quien lee.',
      porQue:
        'Al desmontar desaparecen. En una cláusula `requires` harían falta, y en un concepto se podrían quitar.',
      cita: { recurso: N4950, lugar: '§13.5.4, párr. 1.1' },
    },
    {
      id: 'parentesis/tamano',
      padre: 'parentesis',
      nombre: '`sizeof(T) <= 4`',
      categoria: 'norma',
      queEs: 'Un átomo.',
      porQue:
        'Es una comparación, y ahí no se entra. Para el compilador no tiene nada que ver con `sizeof(T) <= 8`.',
      termino: 'restriccion-atomica',
      cita: { recurso: N4950, lugar: '§13.5.4, párr. 1.5' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'numero', hacia: 'y', explicacion: 'Es el trozo de la izquierda.' },
    { tipo: 'alimenta', desde: 'parentesis/tamano', hacia: 'y', explicacion: 'Es el de la derecha.' },
    {
      tipo: 'describe',
      desde: 'parentesis',
      hacia: 'parentesis/tamano',
      explicacion: 'Lo encierran, y no cuentan.',
    },
    {
      tipo: 'alimenta',
      desde: 'y',
      hacia: 'nombre',
      explicacion: 'Lo que salga es lo que vale el concepto.',
    },
  ],
  recorridos: [
    {
      id: 'desmontar',
      titulo: 'Desmontar `Corto<T>`',
      pasos: [
        { pieza: 'nombre', texto: 'Se cambia el nombre por lo que hay detrás del `=`.' },
        { pieza: 'y', texto: 'Hay un `&&`, y quedan dos trozos.' },
        {
          pieza: 'numero',
          texto: 'Este es un concepto. Se cambia por `Entero<T> || ConComa<T>`, y esos dos, por sus rasgos.',
        },
        { pieza: 'parentesis', texto: 'Se quitan.' },
        { pieza: 'parentesis/tamano', texto: 'Este ya no se puede partir.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.5.4, párr. 1' }],
};

export default diseccion;
