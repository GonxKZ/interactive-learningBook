import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const abseil = (lugar: string) => ({ recurso: 'abseil-2026-swisstables', lugar });

/** Lo que imprime `swisstables/un-grupo`. */
const visto = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'lo escribe `swisstables/un-grupo`',
});

const lamina: Lamina = {
  id: 'lam-swisstable-grupo-de-control',
  titulo: 'Un grupo de dieciséis casillas y sus bytes de control',
  pregunta: '¿Cómo se descartan diez claves de once sin leer ninguna?',
  omite: [
    'Es la tabla de los programas del capítulo, con los grupos alineados de dieciséis en dieciséis. La de Abseil y la de Rust tienen más detalles.',
    'Se dibuja un solo grupo. Una tabla de un millón de casillas tiene 65 536 iguales.',
    'Las once claves son 1, 2, 3… hasta 11, y los bytes son los que les da la función del programa.',
    'Cada casilla ocupa lo que dieciséis bytes de control, y aquí está dibujada mucho más pequeña.',
  ],
  fuentes: [abseil('«Metadata Layout»'), abseil('«Metadata Information»'), abseil('«Metadata Lookup»')],
  piezas: [
    {
      id: 'hash',
      padre: null,
      nombre: 'El hash de la clave',
      categoria: 'implementacion',
      queEs: 'Un número de 64 bits, partido en dos trozos que se usan para cosas distintas.',
      porQue: 'De una sola cuenta salen el sitio donde buscar y una seña con la que descartar.',
      cita: abseil('«Metadata Layout»'),
    },
    {
      id: 'hash/h1',
      padre: 'hash',
      nombre: 'H1',
      categoria: 'implementacion',
      queEs: 'Los 57 bits de arriba. Dicen en qué grupo se empieza a buscar.',
      porQue: 'Reparte las claves entre los grupos.',
      sinElla: 'Habría que mirar todos los bytes de control de la tabla.',
      ocupa: { regla: 'bits del hash', desde: 7, hasta: 63 },
    },
    {
      id: 'hash/h2',
      padre: 'hash',
      nombre: 'H2',
      categoria: 'implementacion',
      queEs: 'Los 7 bits de abajo, que se guardan en el byte de control de la casilla.',
      porQue: 'No se han usado para elegir el grupo, así que dentro de un grupo hay de todos los valores.',
      sinElla: 'Habría que leer todas las claves del grupo.',
      cifras: [visto('el de la clave 7', '0x7b'), visto('el de la clave 12, que no está', '0x6b')],
      ocupa: { regla: 'bits del hash', desde: 0, hasta: 6 },
    },
    {
      id: 'control',
      padre: null,
      nombre: 'Los bytes de control del grupo',
      categoria: 'implementacion',
      queEs: 'Dieciséis bytes seguidos, uno por casilla. Van aparte de las claves.',
      porQue: 'Caben justos en un registro de 128 bits, y por eso los grupos son de dieciséis.',
      sinElla: 'Para saber algo de una casilla habría que leer la clave que tiene dentro.',
      cabida: [{ cuantos: 4, de: 'grupos por línea de 64 bytes' }],
      termino: 'byte-de-control',
    },
    {
      id: 'control/con-clave',
      padre: 'control',
      nombre: 'Un byte con H2',
      categoria: 'implementacion',
      queEs: 'Empieza por 0, y los otros siete bits son el H2 de la clave que hay en su casilla.',
      porQue: 'Si no coincide con el H2 buscado, esa clave no puede ser.',
      detalle: ['En el dibujo, la 1 y la 6 tienen el mismo, 0x35. Compartirlo no estropea nada.'],
      cita: abseil('«Metadata Information»'),
    },
    {
      id: 'control/vacia',
      padre: 'control',
      nombre: 'Un byte de casilla vacía',
      categoria: 'implementacion',
      queEs: 'Vale 0x80, un 1 y siete ceros.',
      porQue: 'Si hay uno en el grupo, la búsqueda se acaba aquí. La clave se habría quedado en esa casilla.',
      sinElla: 'Una búsqueda que falla recorrería todos los grupos.',
      cifras: [visto('en este grupo', '5 de 16')],
    },
    {
      id: 'control/borrada',
      padre: 'control',
      nombre: 'Un byte de casilla borrada',
      categoria: 'implementacion',
      queEs: 'Vale 0xfe. Al meter una clave se puede ocupar, y al buscar no sirve para parar.',
      porQue: 'Recuerda que el grupo estuvo lleno y que alguna clave pudo pasar de largo.',
      sinElla: 'Esas claves dejarían de encontrarse.',
    },
    {
      id: 'buscado',
      padre: null,
      nombre: 'H2 repetido dieciséis veces',
      categoria: 'implementacion',
      queEs: 'Un registro de 128 bits con el mismo byte en las dieciséis posiciones.',
      porQue: 'La instrucción que compara va por parejas, y así el H2 buscado está enfrente de cada casilla.',
    },
    {
      id: 'mascara',
      padre: null,
      nombre: 'La máscara',
      categoria: 'implementacion',
      queEs: 'Un número de 16 bits. Hay un 1 por cada casilla cuyo byte coincide.',
      porQue: 'Los unos se recorren deprisa, y casi nunca hay más de uno.',
      sinElla: 'Habría que mirar los dieciséis resultados uno a uno.',
    },
    {
      id: 'casillas',
      padre: null,
      nombre: 'Las casillas del grupo',
      categoria: 'implementacion',
      queEs: 'Dieciséis parejas de clave y valor, en otro array y en el mismo orden que los bytes.',
      porQue: 'Se leen solo cuando el byte de control dice que puede ser.',
      detalle: ['Con parejas de 16 bytes, un grupo son cuatro líneas de caché.'],
      cabida: [{ cuantos: 4, de: 'parejas de 16 bytes por línea' }],
    },
    {
      id: 'casillas/candidata',
      padre: 'casillas',
      nombre: 'Una casilla que coincide',
      categoria: 'implementacion',
      queEs: 'La que señala un 1 de la máscara. Hay que leer su clave y compararla entera.',
      porQue: 'H2 son siete bits, y dos claves distintas los comparten una vez de cada 128.',
      sinElla: 'La búsqueda podría devolver el valor de otra clave.',
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'hash',
      hacia: 'hash/h1',
      explicacion: 'Se saca con un desplazamiento de siete bits.',
    },
    {
      tipo: 'traduce',
      desde: 'hash/h1',
      hacia: 'control',
      explicacion:
        'El resto entre el número de grupos dice cuál es. Como es una potencia de dos, basta una máscara.',
    },
    {
      tipo: 'alimenta',
      desde: 'hash/h2',
      hacia: 'buscado',
      explicacion: 'Se copia en los dieciséis bytes de un registro.',
    },
    {
      tipo: 'alimenta',
      desde: 'control',
      hacia: 'mascara',
      explicacion: 'Una instrucción lo compara con H2 y otra junta los dieciséis resultados en un número.',
    },
    {
      tipo: 'alimenta',
      desde: 'buscado',
      hacia: 'mascara',
      explicacion: 'Es el otro lado de la comparación.',
    },
    {
      tipo: 'equivale',
      desde: 'control/con-clave',
      hacia: 'hash/h2',
      explicacion: 'Es el H2 que tenía la clave cuando entró.',
    },
    {
      tipo: 'apunta',
      desde: 'mascara',
      hacia: 'casillas/candidata',
      explicacion: 'La posición de cada 1 es el número de la casilla que hay que leer.',
    },
    {
      tipo: 'necesita',
      desde: 'casillas',
      hacia: 'control',
      explicacion: 'Sin el byte no se sabe si en la casilla hay una clave o restos de otra.',
    },
    {
      tipo: 'precede',
      desde: 'control/borrada',
      hacia: 'control/vacia',
      explicacion: 'La búsqueda pasa por delante de las borradas y se para en la primera vacía.',
    },
  ],
  recorridos: [
    {
      id: 'acierto',
      titulo: 'Buscar la clave 7, que está',
      pasos: [
        { pieza: 'hash/h1', texto: 'H1 dice el grupo. Aquí solo hay uno.' },
        { pieza: 'buscado', texto: 'Su H2 es 0x7b, y se copia dieciséis veces.' },
        { pieza: 'mascara', texto: 'Solo coincide la casilla 6. La máscara tiene un uno.' },
        {
          pieza: 'casillas/candidata',
          texto: 'Se lee la clave de la casilla 6. Es la 7, y su valor está al lado.',
        },
      ],
    },
    {
      id: 'coincide-y-no-es',
      titulo: 'Buscar la clave 12, que no está',
      pasos: [
        { pieza: 'hash/h2', texto: 'Su H2 es 0x6b, y da la casualidad de que la clave 2 tiene el mismo.' },
        { pieza: 'mascara', texto: 'Coincide la casilla 1.' },
        { pieza: 'casillas/candidata', texto: 'Se lee la clave y es la 2. No era, y no hay más unos.' },
        {
          pieza: 'control/vacia',
          texto: 'El grupo tiene casillas vacías. La 12 no está, y no hay que seguir.',
        },
      ],
    },
    {
      id: 'grupo-lleno',
      titulo: 'Buscar en un grupo que se llenó',
      pasos: [
        { pieza: 'mascara', texto: 'Ninguno de los dieciséis bytes coincide. La máscara es cero.' },
        {
          pieza: 'control/borrada',
          texto: 'Tampoco hay ninguna vacía. Hay una borrada, y eso no dice que la clave no esté.',
        },
        { pieza: 'hash/h1', texto: 'Se salta a otro grupo y se repite con él.' },
        { pieza: 'control/vacia', texto: 'En el siguiente aparece una vacía, y la búsqueda acaba.' },
      ],
    },
  ],
};

export default lamina;
