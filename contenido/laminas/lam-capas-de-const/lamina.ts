import type { Lamina } from '#dominio/anatomia/lamina.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const cpp23 = (lugar: string) => ({ recurso: N4950, lugar });

const lamina: Lamina = {
  id: 'lam-capas-de-const',
  titulo: 'Qué cierra cada `const`',
  pregunta: '¿Qué se puede cambiar desde `p`, y qué hay que pedir por otro camino?',
  omite: [
    '`volatile`, que se pone en los mismos sitios.',
    'Que el entero haya nacido `const`. Aquí es uno corriente, y el candado está en el camino.',
    'Las referencias, que hacen de último puntero y no se pueden mover.',
  ],
  fuentes: [cpp23('§9.2.9.2, §9.3.4.2 y §7.3.6')],
  piezas: [
    {
      id: 'camino',
      padre: null,
      nombre: '`int const* const* p`',
      categoria: 'ilustracion',
      queEs: 'Tres objetos, uno detrás de otro. `p` señala al del medio, y ese, al entero.',
      porQue: 'Con dos asteriscos caben tres candados, y aquí hay dos.',
    },
    {
      id: 'camino/p',
      padre: 'camino',
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'Un puntero. No tiene candado.',
      porQue: 'Detrás del último asterisco no hay ningún `const`.',
      sinElla: 'No habría por dónde llegar a los otros dos.',
      detalle: [
        '`p = &m;` compila, si `m` es otro puntero como el del medio.',
        'Con `int const* const* const p` también estaría cerrado.',
      ],
      cita: cpp23('§9.3.4.2, párr. 1'),
    },
    {
      id: 'camino/medio',
      padre: 'camino',
      nombre: '`*p`',
      categoria: 'norma',
      queEs: 'Otro puntero, el del medio.',
      porQue: 'Es adonde lleva `p`. Vive en algún sitio y tiene su propio nombre, o está en un array.',
      sinElla: 'Con un solo asterisco se iría derecho al entero.',
      detalle: ['`*p = &otro;` no compila.', 'Quien tenga ese puntero por su nombre puede cambiarlo.'],
    },
    {
      id: 'camino/entero',
      padre: 'camino',
      nombre: '`**p`',
      categoria: 'norma',
      queEs: 'El entero.',
      porQue: 'Es el final del camino.',
      sinElla: 'Los punteros no llevarían a nada.',
      detalle: ['`**p = 5;` no compila.', 'Si el entero no nació `const`, otro puntero puede cambiarlo.'],
    },
    {
      id: 'candados',
      padre: null,
      nombre: 'Los candados',
      categoria: 'norma',
      queEs: 'Cada `const` cierra el objeto que describe lo que tiene a su izquierda.',
      porQue: 'Así se sabe a cuál de los tres se refiere cada uno.',
      termino: 'calificador-cv',
      cita: cpp23('§9.2.9.2, párr. 3'),
    },
    {
      id: 'candados/del-int',
      padre: 'candados',
      nombre: 'El `const` de detrás de `int`',
      categoria: 'norma',
      queEs: 'Cierra el entero.',
      porQue: 'Quien reciba `p` puede leerlo y no cambiarlo.',
      detalle: ['Escrito delante, `const int`, es el mismo.'],
      cita: cpp23('§9.2.9.2, párr. 3'),
    },
    {
      id: 'candados/del-medio',
      padre: 'candados',
      nombre: 'El `const` de detrás del primer asterisco',
      categoria: 'norma',
      queEs: 'Cierra el puntero del medio.',
      porQue: 'Sin él, un `int**` no se podría convertir en esto, porque se abriría un agujero.',
      cita: cpp23('§7.3.6, párr. 3'),
    },
    {
      id: 'otro-camino',
      padre: null,
      nombre: 'Otro camino, `int* q`',
      categoria: 'norma',
      queEs: 'Un puntero sin `const` que señala al mismo entero.',
      porQue: 'Los candados están en los caminos, y puede haber más de uno.',
      detalle: ['`*q = 50;` compila, y la siguiente vez que alguien lea `**p` verá 50.'],
      cita: cpp23('§9.2.9.2, párr. 3'),
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'camino/p', hacia: 'camino/medio', explicacion: 'Un paso.' },
    { tipo: 'apunta', desde: 'camino/medio', hacia: 'camino/entero', explicacion: 'Dos pasos.' },
    {
      tipo: 'protege',
      desde: 'candados/del-medio',
      hacia: 'camino/medio',
      explicacion: 'Desde `p` no se puede cambiar adónde señala.',
    },
    {
      tipo: 'protege',
      desde: 'candados/del-int',
      hacia: 'camino/entero',
      explicacion: 'Desde `p` no se puede escribir en él.',
    },
    {
      tipo: 'apunta',
      desde: 'otro-camino',
      hacia: 'camino/entero',
      explicacion: 'Llega al mismo sitio sin pasar por ningún candado.',
    },
  ],
  recorridos: [
    {
      id: 'tres-asignaciones',
      titulo: 'Tres asignaciones y qué pasa con cada una',
      pasos: [
        {
          pieza: 'camino/p',
          texto: '`p = &m;` compila, con `m` otro puntero como el del medio. `p` no tiene candado.',
        },
        { pieza: 'camino/medio', texto: '`*p = &otro;` no compila.' },
        { pieza: 'candados/del-medio', texto: 'Lo impide este `const`.' },
        { pieza: 'camino/entero', texto: '`**p = 5;` tampoco.' },
        { pieza: 'candados/del-int', texto: 'Lo impide este otro.' },
      ],
    },
    {
      id: 'cambia-solo',
      titulo: 'Un valor que cambia delante de quien no puede tocarlo',
      pasos: [
        { pieza: 'camino/entero', texto: 'Se lee `**p` y sale 10.' },
        { pieza: 'otro-camino', texto: 'Alguien hace `*q = 50;`. Puede, porque su camino no tiene candado.' },
        { pieza: 'camino/entero', texto: 'Se vuelve a leer `**p` y sale 50.' },
      ],
    },
  ],
};

export default lamina;
