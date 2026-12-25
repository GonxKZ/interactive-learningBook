import type { Lamina } from '#dominio/anatomia/lamina.ts';

const INTRO = (lugar: string) => ({ recurso: '04-paper-2019-watson-cheri-intro-2019', lugar });
const GUIA = (lugar: string) => ({ recurso: '04-paper-2020-watson-cheri-c-2020', lugar });

const lamina: Lamina = {
  id: 'lam-una-capacidad-cheri',
  titulo: 'Los 128 bits de una capacidad y el que va aparte',
  pregunta: '¿Qué lleva una capacidad que no lleva un puntero, y qué impide falsificarla?',
  omite: [
    'Es la de un procesador de 64 bits. En uno de 32 mide 64 bits.',
    'Los límites están dibujados como dos números. En los 64 bits de arriba van comprimidos, escritos con respecto a la dirección.',
    'La anchura de cada campo cambia de un procesador a otro, y aquí no se da.',
    'El bloque es inventado, de 32 bytes, y de las direcciones de la memoria se escribe solo el final. De los permisos se ponen tres: faltan los de leer y escribir capacidades.',
  ],
  fuentes: [INTRO('págs. 8 y 9, figura 2.1'), GUIA('págs. 14 a 16')],
  piezas: [
    {
      id: 'capacidad',
      padre: null,
      nombre: 'La capacidad',
      ingles: 'capability',
      categoria: 'implementacion',
      queEs: 'Dieciséis bytes que ocupan el sitio de un puntero, en un registro o en la memoria.',
      porQue: 'Junta la dirección con lo que hace falta para saber si se puede usar.',
      sinElla: 'Habría que buscar los límites en otra parte en cada acceso, o fiarse.',
      detalle: ['En la memoria empieza siempre en un múltiplo de 16.'],
      termino: 'capacidad-de-cheri',
      cita: INTRO('pág. 8, figura 2.1'),
    },
    {
      id: 'capacidad/direccion',
      padre: 'capacidad',
      nombre: 'La dirección',
      ingles: 'address',
      categoria: 'implementacion',
      queEs: 'Los mismos 64 bits que tendría un puntero corriente.',
      porQue: 'Dice qué byte se va a tocar.',
      detalle: [
        'Se puede mover con sumas y restas, como siempre. Puede quedar fuera de los límites, y entonces no deja usarla.',
      ],
      termino: 'direccion-virtual',
      cita: INTRO('pág. 8'),
    },
    {
      id: 'capacidad/limites',
      padre: 'capacidad',
      nombre: 'Los límites',
      ingles: 'bounds',
      categoria: 'implementacion',
      queEs: 'El primer byte que se puede tocar y el primero que ya no.',
      porQue: 'Se comparan con la dirección en cada acceso.',
      sinElla: 'Con un índice demasiado grande se llegaría al bloque de otro.',
      detalle: [
        'Los bloques pequeños tienen los límites exactos. Los grandes han de empezar y acabar en múltiplos de una potencia de dos, porque van comprimidos.',
      ],
      cita: INTRO('págs. 8 y 9'),
    },
    {
      id: 'capacidad/permisos',
      padre: 'capacidad',
      nombre: 'Los permisos',
      ingles: 'permissions',
      categoria: 'implementacion',
      queEs:
        'Qué se puede hacer con lo que hay dentro. Leer, escribir, ejecutar, y si se pueden leer o escribir capacidades.',
      porQue: 'Permiten prestar un bloque a otra función para que lo lea y no lo cambie.',
      cita: INTRO('pág. 8'),
    },
    {
      id: 'capacidad/sello',
      padre: 'capacidad',
      nombre: 'El tipo de objeto',
      ingles: 'object type',
      categoria: 'implementacion',
      queEs: 'Un número que dice si la capacidad está sellada.',
      porQue:
        'Una sellada no se puede usar ni cambiar. Se guarda y se devuelve a quien sabe abrirla, como un handle.',
      cita: INTRO('pág. 8'),
    },
    {
      id: 'validez',
      padre: null,
      nombre: 'La etiqueta de validez',
      ingles: 'validity tag',
      categoria: 'implementacion',
      queEs: 'Un bit que dice si esos 16 bytes son una capacidad de verdad.',
      porQue: 'Es lo que impide fabricar una escribiendo números.',
      sinElla: 'Un texto que cayera encima podría cambiar la dirección o ensanchar los límites.',
      detalle: [
        'No está en ninguna dirección que el programa pueda leer o escribir. Lo guarda el procesador, uno por cada 16 bytes de memoria.',
        'Se apaga en cuanto alguien escribe datos encima, aunque sea un solo byte.',
      ],
      cita: INTRO('págs. 8 y 9'),
    },
    {
      id: 'bloque',
      padre: null,
      nombre: 'El bloque',
      categoria: 'ilustracion',
      queEs: 'Los bytes que quedan entre los límites.',
      porQue: 'Es lo que `malloc` ha entregado con esta capacidad.',
      detalle: ['No sabe cuántas capacidades llevan a él. Si se libera, siguen todas como estaban.'],
    },
    {
      id: 'mas-estrecha',
      padre: null,
      nombre: 'Otra sacada de ella',
      categoria: 'ilustracion',
      queEs: 'Una capacidad para un trozo del bloque, con permiso de leer y nada más.',
      porQue:
        'De una capacidad se sacan otras con menos, para dar a cada parte del programa lo que necesita.',
      sinElla: 'Quien recibe un trozo recibiría el bloque entero.',
      detalle: ['Si se piden límites más anchos o un permiso que no estaba, el resultado no vale.'],
      termino: 'capacidad-de-cheri',
      cita: INTRO('pág. 9, §2.3'),
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'capacidad/direccion',
      hacia: 'bloque',
      explicacion: 'Lleva a uno de sus bytes.',
    },
    {
      tipo: 'describe',
      desde: 'capacidad/limites',
      hacia: 'bloque',
      explicacion: 'Dicen dónde empieza y dónde acaba.',
    },
    {
      tipo: 'controla',
      desde: 'capacidad/permisos',
      hacia: 'bloque',
      explicacion: 'Dicen qué se puede hacer con él usando esta capacidad. Otra puede permitir otra cosa.',
    },
    {
      tipo: 'protege',
      desde: 'capacidad/limites',
      hacia: 'bloque',
      explicacion: 'Lo que haya fuera no se puede tocar por aquí.',
    },
    {
      tipo: 'controla',
      desde: 'capacidad/sello',
      hacia: 'capacidad',
      explicacion: 'Mientras esté sellada no sirve para leer ni escribir.',
    },
    {
      tipo: 'protege',
      desde: 'validez',
      hacia: 'capacidad',
      explicacion: 'Si alguien la estropea, deja de ser una capacidad.',
    },
    {
      tipo: 'copia',
      desde: 'mas-estrecha',
      hacia: 'capacidad',
      explicacion: 'Sale de ella, con los mismos límites y permisos o con menos.',
    },
    {
      tipo: 'apunta',
      desde: 'mas-estrecha',
      hacia: 'bloque',
      explicacion: 'Lleva a un trozo.',
    },
  ],
  recorridos: [
    {
      id: 'leer-un-byte',
      titulo: 'Leer un byte',
      pasos: [
        { pieza: 'validez', texto: 'Está encendida. Es una capacidad.' },
        { pieza: 'capacidad/sello', texto: 'No está sellada.' },
        { pieza: 'capacidad/permisos', texto: 'Tiene el de leer.' },
        { pieza: 'capacidad/limites', texto: 'La dirección cae dentro.' },
        {
          pieza: 'bloque',
          texto: 'Se lee. Si algo de lo anterior falla, hay una excepción y no se lee nada.',
        },
      ],
    },
    {
      id: 'un-byte-encima',
      titulo: 'Un texto demasiado largo le cae encima',
      pasos: [
        {
          pieza: 'capacidad/direccion',
          texto:
            'La última letra, una `@`, cae en un byte de la dirección, que era `0c` y pasa a ser `40`. Ahora lleva 52 bytes más allá, fuera del bloque.',
        },
        {
          pieza: 'validez',
          texto: 'El procesador apaga la etiqueta, porque lo que se ha escrito son datos.',
        },
        {
          pieza: 'capacidad',
          texto:
            'Los otros quince bytes están como antes y ya no sirven. Quien intente usarla recibe una excepción.',
        },
      ],
    },
    {
      id: 'prestar-un-trozo',
      titulo: 'Prestar un trozo',
      pasos: [
        { pieza: 'capacidad', texto: 'Quien tiene el bloque entero saca otra capacidad.' },
        { pieza: 'mas-estrecha', texto: 'Lleva límites más cerrados y solo deja leer.' },
        { pieza: 'bloque', texto: 'Quien la recibe ve su trozo. No puede volver a ensancharla.' },
      ],
    },
  ],
};

export default lamina;
