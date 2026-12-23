import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `000000000000000000000000000110 000000000000000000000001100 0101000
000000000000000000000000000101 000000000010001000101110000 1111111
`;

const diseccion: Diseccion = {
  id: 'dis-pixel-de-visibilidad',
  titulo: 'Dos triángulos que quieren el mismo píxel',
  pregunta: '¿Por qué gana el de arriba, si el de abajo tiene más unos?',
  gramatica: 'text',
  texto,
  seLee:
    'El de arriba está a profundidad 6, y es el triángulo 40 del grupo 12. El de abajo está a 5, y es el 127 del grupo 70 000. Los espacios son para leerlo, y en la memoria van los 64 bits seguidos.',
  tramos: {
    cerca: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 66 }],
    'cerca/profundidad': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 30 }],
    'cerca/grupo': [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 58 }],
    'cerca/triangulo': [{ linea: 1, columna: 60, lineaFinal: 1, columnaFinal: 66 }],
    lejos: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 66 }],
    'lejos/profundidad': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 30 }],
    'lejos/quien': [{ linea: 2, columna: 32, lineaFinal: 2, columnaFinal: 66 }],
  },
  piezas: [
    {
      id: 'cerca',
      padre: null,
      nombre: 'El que queda',
      categoria: 'ilustracion',
      queEs: 'El número mayor de los dos.',
      porQue: 'El atómico compara los 64 bits de una vez y deja el más grande.',
      sinElla: 'El píxel se quedaría a cero, que quiere decir que no hay nada.',
    },
    {
      id: 'cerca/profundidad',
      padre: 'cerca',
      nombre: 'La profundidad',
      ingles: 'depth',
      categoria: 'implementacion',
      queEs: 'Treinta bits. Crece al acercarse a la cámara.',
      porQue: 'Está arriba, y es lo primero que decide cuál de dos números es mayor.',
      sinElla: 'Ganaría el grupo que tuviera el número más alto.',
      cifras: [{ nombre: 'Vale', valor: '6', categoria: 'ilustracion' }],
    },
    {
      id: 'cerca/grupo',
      padre: 'cerca',
      nombre: 'El grupo',
      ingles: 'visible cluster index',
      categoria: 'implementacion',
      queEs: 'Veintisiete bits con el lugar que ocupa en la lista de los que se dibujan.',
      porQue: 'La lista dice de qué objeto es, y con eso basta para encontrar lo demás.',
      sinElla: 'Se sabría a qué distancia está el píxel, pero no de qué es.',
      cifras: [{ nombre: 'Vale', valor: '12', categoria: 'ilustracion' }],
    },
    {
      id: 'cerca/triangulo',
      padre: 'cerca',
      nombre: 'El triángulo',
      ingles: 'triangle index',
      categoria: 'implementacion',
      queEs: 'Siete bits, porque en un grupo hay 128 como mucho.',
      porQue: 'De él salen los tres vértices, y con ellos el color.',
      sinElla: 'Habría que buscarlo entre los 128.',
      cifras: [{ nombre: 'Vale', valor: '40', categoria: 'ilustracion' }],
    },
    {
      id: 'lejos',
      padre: null,
      nombre: 'El que se pierde',
      categoria: 'ilustracion',
      queEs: 'Está detrás, y puede haber llegado antes o después.',
      porQue: 'Quedarse con el mayor da lo mismo en cualquier orden.',
      sinElla: 'No habría nada que comparar.',
    },
    {
      id: 'lejos/profundidad',
      padre: 'lejos',
      nombre: 'Su profundidad',
      categoria: 'implementacion',
      queEs: 'Una unidad menos que la del otro.',
      porQue: 'Una sola unidad aquí pesa más que los 34 bits de la derecha juntos.',
      sinElla: 'No perdería.',
      cifras: [{ nombre: 'Vale', valor: '5', categoria: 'ilustracion' }],
    },
    {
      id: 'lejos/quien',
      padre: 'lejos',
      nombre: 'Su grupo y su triángulo',
      categoria: 'implementacion',
      queEs: 'El 127 del grupo 70 000. Son números más grandes que los del otro.',
      porQue: 'Solo se miran si las profundidades empatan.',
      sinElla: 'Con las profundidades empatadas no habría manera de decidir igual en todos los fotogramas.',
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'cerca/profundidad',
      hacia: 'lejos/profundidad',
      explicacion: 'Se comparan estas dos, y con eso está decidido.',
    },
    {
      tipo: 'compite',
      desde: 'cerca/grupo',
      hacia: 'lejos/quien',
      explicacion: 'Decidirían ellos si las profundidades fueran iguales.',
    },
    {
      tipo: 'posee',
      desde: 'cerca/grupo',
      hacia: 'cerca/triangulo',
      explicacion: 'El número del triángulo solo significa algo dentro de su grupo.',
    },
    {
      tipo: 'compite',
      desde: 'cerca',
      hacia: 'lejos',
      explicacion: 'El píxel guarda uno solo.',
    },
  ],
  recorridos: [
    {
      id: 'cual-gana',
      titulo: 'Cuál se queda en el píxel',
      pasos: [
        {
          pieza: 'cerca/profundidad',
          texto: 'De izquierda a derecha, los dos números van iguales hasta aquí.',
        },
        {
          pieza: 'lejos/profundidad',
          texto: 'Donde uno tiene 110, el otro tiene 101. El de arriba es mayor.',
        },
        { pieza: 'lejos/quien', texto: 'Todos estos unos ya no cuentan.' },
        { pieza: 'cerca/grupo', texto: 'Con el que ha ganado se sabe de quién es el píxel.' },
        { pieza: 'cerca/triangulo', texto: 'Y qué triángulo hay que ir a buscar para darle color.' },
      ],
    },
  ],
  fuentes: [{ recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'p. 84' }],
};

export default diseccion;
