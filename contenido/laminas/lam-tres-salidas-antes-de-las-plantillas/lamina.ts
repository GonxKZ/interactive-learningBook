import type { Lamina } from '#dominio/anatomia/lamina.ts';

const STROUSTRUP = '08-paper-1988-stroustrup-parameterized-types';
const HISTORIA = '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991';
const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-tres-salidas-antes-de-las-plantillas',
  titulo: 'Lo que cuesta un máximo para cualquier tipo',
  pregunta: '¿Qué se pierde con cada manera de escribir una función para muchos tipos?',
  omite: [
    'Los conceptos, que ponen en la firma lo que se le pide al tipo.',
    'Heredar de una clase común, que se cuenta en otro capítulo.',
    'Cuánto tarda en compilar cada una y cuánto ocupa el programa.',
  ],
  fuentes: [
    { recurso: STROUSTRUP, lugar: '§§1 y 4' },
    { recurso: HISTORIA, lugar: 'pág. 37' },
    { recurso: C23, lugar: '§§6.10.5 y 7.24.5.2' },
  ],
  piezas: [
    {
      id: 'copiar',
      padre: null,
      nombre: 'Copiar',
      categoria: 'ilustracion',
      queEs: 'Una función escrita a mano para cada tipo.',
      porQue: 'Cada una se lee y se comprueba como cualquier otra función.',
      detalle: ['Para un tipo nuevo hay que volver a copiar, y un arreglo hay que hacerlo en todas.'],
    },
    {
      id: 'void',
      padre: null,
      nombre: '`void *`',
      categoria: 'norma',
      queEs: 'Una función que recibe direcciones sin tipo y otra que sabe comparar.',
      porQue: 'Es la única que se puede entregar ya compilada, para tipos que aún no existen.',
      detalle: ['Así es `qsort`.', 'Si la comparación es de otro tipo, compila igual.'],
      cita: { recurso: C23, lugar: '§7.24.5.2' },
    },
    {
      id: 'macro',
      padre: null,
      nombre: 'Una macro',
      categoria: 'norma',
      queEs: 'Un texto que se pone en el sitio de la llamada antes de compilar.',
      porQue: 'Vale para cualquier tipo que tenga las operaciones que usa.',
      detalle: ['Con `MAX(i++, j)`, `i` aumenta dos veces.', 'No respeta los ámbitos.'],
      termino: 'macro',
      cita: { recurso: C23, lugar: '§6.10.5' },
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: 'Una plantilla',
      categoria: 'norma',
      queEs: 'Una función con un hueco para el tipo, que se rellena al compilar.',
      porQue: 'El compilador escribe las copias que antes se escribían a mano.',
      detalle: [
        'Hace falta su código fuente en cada archivo que la usa.',
        'Lo que se le pide al tipo no está en la firma.',
      ],
      termino: 'plantilla-de-funcion',
      cita: { recurso: CPP23, lugar: '§13.7.7.1, párr. 1' },
    },
    {
      id: 'una-vez',
      padre: null,
      nombre: 'Se escribe una vez',
      categoria: 'ilustracion',
      queEs: 'Hay un solo sitio que leer y que corregir.',
      porQue: 'Y sirve para los tipos que se inventen después.',
    },
    {
      id: 'comprobada',
      padre: null,
      nombre: 'Se comprueban los tipos',
      categoria: 'ilustracion',
      queEs: 'Si se mezclan dos tipos que no van juntos, el compilador lo dice.',
      porQue: 'El error sale antes de ejecutar.',
    },
    {
      id: 'directa',
      padre: null,
      nombre: 'Compara sin llamar a nadie',
      categoria: 'ilustracion',
      queEs: 'La comparación queda dentro de la función y sale en una o dos instrucciones.',
      porQue:
        'Con `void *` hay que saltar a otra función cada vez, porque al compilar no se sabía cuál iba a ser.',
      capitulo: 'datos-y-operaciones',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'copiar', hacia: 'comprobada', explicacion: 'Cada función dice sus tipos.' },
    { tipo: 'alimenta', desde: 'copiar', hacia: 'directa', explicacion: 'Cada función lleva su `<`.' },
    { tipo: 'alimenta', desde: 'void', hacia: 'una-vez', explicacion: 'Una sola función para todos.' },
    { tipo: 'alimenta', desde: 'macro', hacia: 'una-vez', explicacion: 'Una sola línea para todos.' },
    {
      tipo: 'alimenta',
      desde: 'macro',
      hacia: 'directa',
      explicacion: 'El texto acaba en el sitio de la llamada.',
    },
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'una-vez', explicacion: 'Se escribe una.' },
    {
      tipo: 'alimenta',
      desde: 'plantilla',
      hacia: 'comprobada',
      explicacion: 'Cada función que sale de ella tiene sus tipos.',
    },
    {
      tipo: 'alimenta',
      desde: 'plantilla',
      hacia: 'directa',
      explicacion: 'Se compila para un tipo concreto.',
    },
  ],
  recorridos: [
    {
      id: 'que-pierde-cada-una',
      titulo: 'Qué pierde cada una',
      pasos: [
        { pieza: 'copiar', texto: 'Se comprueba y es rápida. Hay que escribirla otra vez para cada tipo.' },
        { pieza: 'void', texto: 'Se escribe una vez. Pierde el tipo, y compara llamando a otra función.' },
        {
          pieza: 'macro',
          texto: 'Se escribe una vez y no llama a nadie. Repite lo que se le da y no mira los tipos.',
        },
        {
          pieza: 'plantilla',
          texto:
            'Tiene las tres cosas. A cambio, hay que dar el código fuente, y sus errores salen por dentro.',
        },
      ],
    },
  ],
};

export default lamina;
