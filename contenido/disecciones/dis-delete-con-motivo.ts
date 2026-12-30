import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const CPP26 = '07-spec-2026-wg21-cpp26-n5050';

const texto = `void poner_vidas(int cuantas);
void poner_vidas(double) = delete("las vidas van enteras");
`;

const diseccion: Diseccion = {
  id: 'dis-delete-con-motivo',
  titulo: 'Una función escrita para que no se use',
  pregunta: '¿Por qué declarar algo que no se puede llamar?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Poner vidas recibe un entero. La versión que recibe un double está prohibida, y si alguien la llama el compilador le dirá que las vidas van enteras.',
  tramos: {
    buena: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 31 }],
    prohibida: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 25 }],
    delete: [{ linea: 2, columna: 26, lineaFinal: 2, columnaFinal: 34 }],
    motivo: [{ linea: 2, columna: 34, lineaFinal: 2, columnaFinal: 59 }],
  },
  piezas: [
    {
      id: 'buena',
      padre: null,
      nombre: 'La que sí se usa',
      categoria: 'norma',
      queEs: 'Recibe un `int`.',
      porQue: 'Sola, aceptaría también `poner_vidas(2.7)` y pondría 2.',
      sinElla: 'No habría ninguna forma de poner vidas.',
    },
    {
      id: 'prohibida',
      padre: null,
      nombre: 'La que se prohíbe',
      categoria: 'norma',
      queEs: 'Una declaración como otra cualquiera, con el mismo nombre.',
      porQue: 'Con un número con decimales encaja mejor que la de arriba, y el compilador la elige.',
      sinElla: 'El 2.7 se convertiría en un 2 y la llamada iría a la otra.',
      cita: { recurso: CPP23, lugar: '§12.2.1' },
    },
    {
      id: 'delete',
      padre: null,
      nombre: '`= delete`',
      categoria: 'norma',
      queEs: 'Dice que elegir esta función es un error.',
      porQue: 'Se comprueba después de elegir. Si no estuviera entre las posibles, no podría ganar.',
      sinElla: 'Se podría llamar, y el enlazador la echaría en falta.',
      detalle: ['Se puede prohibir cualquier función, y no solo las de una clase.'],
      cita: { recurso: CPP23, lugar: '§9.5.3, párr. 2' },
    },
    {
      id: 'motivo',
      padre: null,
      nombre: 'El motivo',
      categoria: 'norma',
      queEs: 'Un texto que el compilador añade al error.',
      porQue: '«Función borrada» no le dice a nadie qué tiene que escribir en su lugar.',
      detalle: ['Es de C++26. GCC 15.2 y Clang 21 ya lo admiten.'],
      cita: { recurso: CPP26, lugar: '§9.6.3, párr. 2' },
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'prohibida',
      hacia: 'buena',
      explicacion: 'Las dos se llaman igual. Gana la que encaja mejor con el argumento.',
    },
    { tipo: 'controla', desde: 'delete', hacia: 'prohibida', explicacion: 'Hace que elegirla no compile.' },
    { tipo: 'describe', desde: 'motivo', hacia: 'delete', explicacion: 'Explica por qué.' },
  ],
  recorridos: [
    {
      id: 'con-un-2-7',
      titulo: 'Qué pasa con `poner_vidas(2.7)`',
      pasos: [
        { pieza: 'buena', texto: 'Podría ser esta, convirtiendo el número.' },
        { pieza: 'prohibida', texto: 'Esta encaja sin convertir nada, así que gana.' },
        { pieza: 'delete', texto: 'La elegida está prohibida. Error.' },
        { pieza: 'motivo', texto: 'Y el error dice por qué.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§9.5.3' },
    { recurso: CPP26, lugar: '§9.6.3' },
  ],
};

export default diseccion;
