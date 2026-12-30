import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const PFENNING = {
  recurso: '06-2014-cmu-15411-pfenning-02-instruction-selection',
  lugar: '§4, p. L2.2 y L2.3',
};

const nodo = (id: string, resto: Omit<Pieza, 'id' | 'padre' | 'categoria'>): Pieza => ({
  id: `arbol/${id}`,
  padre: 'arbol',
  categoria: 'implementacion',
  ...resto,
});

const lamina: Lamina = {
  id: 'lam-baldosas-sobre-un-arbol',
  titulo: 'El árbol de `v[i + 2]`',
  pregunta: '¿Con qué instrucciones de x86-64 se pueden tapar las cuatro operaciones de este árbol?',
  omite: [
    'Hay más coberturas de las tres que se dibujan. Son las que usan las baldosas de `baldosas.ts`.',
    'Los costes son los de la tabla del capítulo, diez por ciclo y uno por instrucción, y suman los ciclos como si nada se hiciera a la vez.',
  ],
  fuentes: [PFENNING],
  piezas: [
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol',
      ingles: 'IR tree',
      categoria: 'implementacion',
      queEs: 'Lo que hay que calcular. Cada operación está encima de lo que necesita.',
      porQue:
        'En un árbol se ve de un vistazo qué operaciones están juntas y puede hacer una sola instrucción.',
      sinElla: 'Habría que buscar las que encajan entre líneas que pueden estar separadas.',
      cita: PFENNING,
    },
    nodo('carga', {
      nombre: 'La carga',
      ingles: 'load',
      queEs: 'Lee ocho bytes de la dirección que se calcula debajo.',
      porQue: 'Es la raíz, el valor que devuelve la función.',
      sinElla: 'Se devolvería la dirección, y no lo que hay en ella.',
    }),
    nodo('suma-16', {
      nombre: 'La suma del 16',
      queEs: 'Suma dieciséis bytes a la dirección.',
      porQue: 'El `+ 2` son dos elementos, y cada uno ocupa ocho bytes.',
      sinElla: 'Se leería `v[i]`.',
    }),
    nodo('dieciseis', {
      nombre: '`16`',
      queEs: 'Un número que se conoce al compilar.',
      porQue: 'Como no cambia, puede ir escrito dentro de una instrucción.',
      sinElla: 'La suma no tendría su segundo lado.',
    }),
    nodo('suma-v', {
      nombre: 'La suma de `v`',
      queEs: 'Junta el principio del array con lo que hay que avanzar.',
      porQue: 'Los elementos están detrás de `v`, uno a continuación de otro.',
      sinElla: 'Se leería de una dirección que no tiene que ver con el array.',
    }),
    nodo('v', {
      nombre: '`v`',
      queEs: 'La dirección del primer elemento. Llega en `rdi`.',
      porQue: 'No hay nada que calcular. Ya está en un registro.',
      sinElla: 'No se sabría dónde empieza el array.',
    }),
    nodo('mul', {
      nombre: 'La multiplicación por 8',
      queEs: 'Convierte un número de elementos en un número de bytes.',
      porQue: 'Cada `int64_t` ocupa ocho.',
      sinElla: 'Se avanzaría un byte por elemento.',
    }),
    nodo('i', {
      nombre: '`i`',
      queEs: 'El índice. Llega en `rsi`.',
      porQue: 'Tampoco hay que calcularlo.',
      sinElla: 'Se leería siempre el mismo elemento.',
    }),
    nodo('ocho', {
      nombre: '`8`',
      queEs: 'Lo que ocupa un elemento, en bytes.',
      porQue: 'Es una de las cuatro escalas que admite una dirección de x86-64. Con un 12 no valdría.',
      sinElla: 'La multiplicación no tendría su segundo lado.',
      termino: 'modo-de-direccionamiento',
    }),
    {
      id: 'una',
      padre: null,
      nombre: 'Una sola baldosa',
      categoria: 'implementacion',
      queEs: '`movq 16(%rdi,%rsi,8), %rax`. Cuesta 51.',
      porQue:
        'La dirección entera cabe en la instrucción, y el procesador hace esa cuenta de camino a la memoria.',
      termino: 'modo-de-direccionamiento',
      detalle: ['Es la que eligen Clang y GCC, y también la que elige la selección voraz.'],
    },
    {
      id: 'dos',
      padre: null,
      nombre: 'Dos baldosas',
      categoria: 'implementacion',
      queEs: '`leaq (%rdi,%rsi,8), %rax` y `movq 16(%rax), %rax`. Cuestan 62.',
      porQue:
        'La primera deja en un registro la dirección de `v[i]`, y la segunda lee dos elementos más allá.',
      detalle: ['Sería buena si alguien más necesitara la dirección de `v[i]`.'],
    },
    {
      id: 'dos/leaq',
      padre: 'dos',
      nombre: '`leaq (%rdi,%rsi,8), %rax`',
      categoria: 'implementacion',
      queEs: 'Tapa la multiplicación y la suma de `v`. Cuesta 11.',
      porQue: 'Suma dos cosas, y eso lo hace en un ciclo.',
      sinElla: 'La carga no tendría de dónde partir.',
    },
    {
      id: 'dos/movq',
      padre: 'dos',
      nombre: '`movq 16(%rax), %rax`',
      categoria: 'implementacion',
      queEs: 'Tapa la carga y la suma del 16. Cuesta 51.',
      porQue: 'El 16 va escrito en la instrucción.',
      sinElla: 'Quedaría sin tapar la raíz del árbol.',
    },
    {
      id: 'cuatro',
      padre: null,
      nombre: 'Una baldosa por operación',
      categoria: 'implementacion',
      queEs: '`imulq`, `addq`, `addq` y `movq`. Cuestan 104.',
      porQue: 'Con las baldosas pequeñas siempre se puede tapar cualquier árbol.',
      detalle: ['Quien escribe un selector suele empezar por estas y añade después las grandes.'],
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'arbol/suma-16',
      hacia: 'arbol/carga',
      explicacion: 'La dirección de la que se lee.',
    },
    {
      tipo: 'alimenta',
      desde: 'arbol/suma-v',
      hacia: 'arbol/suma-16',
      explicacion: 'La dirección de `v[i]`.',
    },
    {
      tipo: 'alimenta',
      desde: 'arbol/dieciseis',
      hacia: 'arbol/suma-16',
      explicacion: 'Dos elementos, en bytes.',
    },
    { tipo: 'alimenta', desde: 'arbol/v', hacia: 'arbol/suma-v', explicacion: 'El principio del array.' },
    {
      tipo: 'alimenta',
      desde: 'arbol/mul',
      hacia: 'arbol/suma-v',
      explicacion: 'Cuántos bytes hay que avanzar.',
    },
    { tipo: 'alimenta', desde: 'arbol/i', hacia: 'arbol/mul', explicacion: 'Cuántos elementos.' },
    { tipo: 'alimenta', desde: 'arbol/ocho', hacia: 'arbol/mul', explicacion: 'Cuánto ocupa cada uno.' },
    { tipo: 'transforma', desde: 'arbol', hacia: 'una', explicacion: 'Las cuatro operaciones, de una vez.' },
    {
      tipo: 'transforma',
      desde: 'arbol/mul',
      hacia: 'dos/leaq',
      explicacion: 'Es la escala de su dirección.',
    },
    { tipo: 'transforma', desde: 'arbol/suma-v', hacia: 'dos/leaq', explicacion: '`v` es la base.' },
    { tipo: 'transforma', desde: 'arbol/suma-16', hacia: 'dos/movq', explicacion: 'Es su desplazamiento.' },
    {
      tipo: 'transforma',
      desde: 'arbol/carga',
      hacia: 'dos/movq',
      explicacion: 'Es lo que hace `movq` con una dirección.',
    },
    {
      tipo: 'alimenta',
      desde: 'dos/leaq',
      hacia: 'dos/movq',
      explicacion: 'Por un registro, que es la junta entre las dos baldosas.',
    },
    { tipo: 'transforma', desde: 'arbol', hacia: 'cuatro', explicacion: 'Una instrucción por operación.' },
    { tipo: 'compite', desde: 'una', hacia: 'dos', explicacion: 'Tapan lo mismo. 51 contra 62.' },
    { tipo: 'compite', desde: 'dos', hacia: 'cuatro', explicacion: '62 contra 104.' },
  ],
  recorridos: [
    {
      id: 'la-mas-grande-primero',
      titulo: 'Primero la más grande',
      pasos: [
        { pieza: 'arbol/carga', texto: 'Se empieza por la raíz.' },
        { pieza: 'arbol', texto: 'La baldosa más grande encaja, y se pone.' },
        { pieza: 'arbol/v', texto: 'De lo que tapa asoman dos hojas. Una es `v`, que ya está en `rdi`.' },
        { pieza: 'arbol/i', texto: 'La otra es `i`, que está en `rsi`. No queda nada por tapar.' },
      ],
    },
    {
      id: 'de-abajo-arriba',
      titulo: 'La misma cuenta en dos instrucciones',
      pasos: [
        { pieza: 'arbol/mul', texto: 'Ocho veces `i`.' },
        { pieza: 'arbol/suma-v', texto: 'Más `v`.' },
        { pieza: 'arbol', texto: 'Las dos caben en una `leaq`, que deja la dirección en `rax`.' },
        { pieza: 'arbol/suma-16', texto: 'Faltan los dieciséis bytes.' },
        { pieza: 'arbol', texto: 'Van dentro de la propia carga, en una `movq`.' },
      ],
    },
  ],
};

export default lamina;
