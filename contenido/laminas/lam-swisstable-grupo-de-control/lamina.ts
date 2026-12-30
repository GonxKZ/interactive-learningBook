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
    'Se dibuja un grupo cada vez. Una tabla de un millón de casillas tiene 65 536 iguales.',
    'Las claves son 1, 2, 3… y los bytes, los que les da la función del programa. Los valores se han puesto para el dibujo.',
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
      id: 'grupos',
      padre: null,
      nombre: 'Los grupos de la tabla',
      categoria: 'implementacion',
      queEs: 'Las casillas, de dieciséis en dieciséis. Una búsqueda mira un grupo entero cada vez.',
      porQue: 'Una clave que no cabe en el suyo salta a otro, y la búsqueda da los mismos saltos.',
      cifras: [visto('en la tabla de once claves', '1')],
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
      nombre: 'El byte buscado, dieciséis veces',
      categoria: 'implementacion',
      queEs: 'Un registro de 128 bits con el mismo byte en las dieciséis posiciones.',
      porQue:
        'La instrucción que compara va por parejas, y así el byte buscado está enfrente de cada casilla.',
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
      hacia: 'grupos',
      explicacion:
        'El resto entre el número de grupos dice cuál es. Como es una potencia de dos, basta una máscara.',
    },
    {
      tipo: 'posee',
      desde: 'grupos',
      hacia: 'control',
      explicacion: 'Cada grupo tiene sus dieciséis bytes, y sus dieciséis casillas.',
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
      titulo: 'Buscar la 7, que está',
      pasos: [
        {
          pieza: 'hash/h1',
          texto: 'Se calcula el hash de la 7. H1 dice en qué grupo mirar, y en esta tabla hay uno solo.',
        },
        {
          pieza: 'buscado',
          texto: 'H2 es 7b. Se copia dieciséis veces, y queda una copia detrás de cada byte de control.',
        },
        {
          pieza: 'mascara',
          texto:
            'Se comparan las dieciséis parejas a la vez. Solo coincide la casilla 6, y la máscara tiene un uno.',
        },
        {
          pieza: 'casillas/candidata',
          texto: 'Se lee esa casilla. La clave es la 7, y su valor está al lado.',
        },
      ],
    },
    {
      id: 'fallo',
      titulo: 'Descartar once sin leer ninguna',
      pasos: [
        { pieza: 'hash', texto: 'Se busca la 13. Su H2 es 22.' },
        {
          pieza: 'mascara',
          texto: 'Ningún byte es 22, y la máscara es cero. No hay que leer ninguna de las once claves.',
        },
        {
          pieza: 'control/vacia',
          texto:
            'Falta saber si queda sitio en el grupo. Se compara con 80, el byte de una vacía, y salen cinco unos. La 13 se habría quedado en la primera de esas cinco, así que no está.',
        },
      ],
    },
    {
      id: 'coincide-y-no-es',
      titulo: 'Tener el mismo H2 y no ser',
      pasos: [
        { pieza: 'hash', texto: 'Se busca la 12, que tampoco está. Su H2 es 6b.' },
        { pieza: 'mascara', texto: 'Coincide el byte de la casilla 1.' },
        {
          pieza: 'casillas/candidata',
          texto: 'Se lee la clave, y es la 2. Tiene el mismo H2 por casualidad.',
        },
        {
          pieza: 'control/vacia',
          texto: 'No quedan más unos. Se pregunta por las vacías, hay cinco, y la 12 no está.',
        },
      ],
    },
    {
      id: 'dos-unos',
      titulo: 'Dos que coinciden',
      pasos: [
        { pieza: 'mascara', texto: 'Se busca la 6. Su H2 es 35, y ese byte lo tienen dos casillas.' },
        {
          pieza: 'casillas/candidata',
          texto: 'Se empieza por la casilla de número más bajo, la 0. Dentro está la 1, que no es.',
        },
        { pieza: 'mascara', texto: 'Ese uno se borra de la máscara, y queda el otro.' },
        { pieza: 'casillas/candidata', texto: 'En la casilla 5 está la 6.' },
      ],
    },
    {
      id: 'todos-iguales',
      titulo: 'Un H2 que no distingue',
      pasos: [
        {
          pieza: 'hash',
          texto:
            'Con otra función hash, los siete bits de abajo son siempre cero. Se busca la 11, y las once claves tienen el mismo byte.',
        },
        { pieza: 'mascara', texto: 'Coinciden todas las que hay. La máscara tiene once unos.' },
        {
          pieza: 'casillas/candidata',
          texto: 'Hay que leerlas una por una, y la 11 es la última. Los bytes de control no han servido.',
        },
      ],
    },
    {
      id: 'meter',
      titulo: 'Meter la 12',
      pasos: [
        {
          pieza: 'mascara',
          texto:
            'Se ha buscado, y no está. Ahora se quiere saber qué casillas no tienen clave. Son las de los bytes que empiezan por 1, y para eso no hay que comparar con nada.',
        },
        {
          pieza: 'control/con-clave',
          texto: 'La primera es la casilla 11. En su byte se escribe el H2 de la 12, que es 6b.',
        },
        { pieza: 'casillas/candidata', texto: 'Y en la casilla, la clave y el valor.' },
      ],
    },
    {
      id: 'quitar',
      titulo: 'Quitar sin dejar marca',
      pasos: [
        { pieza: 'casillas/candidata', texto: 'Se quiere quitar la 7. Se busca, y está en la casilla 6.' },
        {
          pieza: 'control/vacia',
          texto:
            'Antes de tocar nada se mira si hay alguna vacía. Hay cinco, y eso quiere decir que el grupo no se ha llenado nunca.',
        },
        {
          pieza: 'control/vacia',
          texto: 'Entonces basta con escribir 80 en su byte. La casilla vuelve a estar vacía.',
        },
      ],
    },
    {
      id: 'crecer',
      titulo: 'Crecer al doble',
      pasos: [
        {
          pieza: 'grupos',
          texto: 'Hay catorce claves en dieciséis casillas, que son siete octavos. Llega la 15.',
        },
        {
          pieza: 'grupos',
          texto: 'Todavía no entra. Antes se pide otra tabla con el doble de casillas, dos grupos.',
        },
        {
          pieza: 'control/con-clave',
          texto:
            'Las catorce se meten en ella, una a una. Cuatro van al grupo 0 y diez al 1. Los bytes son los de antes, porque H2 no cambia con el tamaño.',
        },
        {
          pieza: 'casillas/candidata',
          texto: 'Y ahora entra la 15. Le toca el grupo 0, y se queda en la casilla 4.',
        },
      ],
    },
    {
      id: 'grupo-lleno',
      titulo: 'No caber en su grupo',
      pasos: [
        {
          pieza: 'hash/h1',
          texto:
            'Esta tabla tiene cuatro grupos y las claves del 1 al 53. Llega la 59. Su H1 acaba en 01, así que quiere el grupo 1.',
        },
        { pieza: 'mascara', texto: 'Se busca en él, y ningún byte es 67. Ahí no está.' },
        {
          pieza: 'mascara',
          texto: 'Se pregunta por las vacías, y la máscara es cero otra vez. El grupo está lleno.',
        },
        {
          pieza: 'grupos',
          texto: 'Se salta al siguiente, el 2. Los dieciséis bytes son otros, y se empieza de nuevo.',
        },
        {
          pieza: 'casillas/candidata',
          texto: 'Aquí tampoco está, y hay seis vacías. La 59 se queda en la primera, la casilla 10.',
        },
      ],
    },
    {
      id: 'paso-de-largo',
      titulo: 'Buscar la que se fue a otro',
      pasos: [
        { pieza: 'mascara', texto: 'Se busca la 59 en su grupo, el 1. Ningún byte es 67.' },
        {
          pieza: 'mascara',
          texto: 'Tampoco hay ninguna vacía. Con el grupo lleno, la clave puede estar en otro.',
        },
        { pieza: 'grupos', texto: 'Se da el mismo salto que al meterla, y se llega al 2.' },
        { pieza: 'casillas/candidata', texto: 'Coincide la casilla 10, y es ella.' },
      ],
    },
    {
      id: 'quitar-de-uno-lleno',
      titulo: 'Quitar de un grupo lleno',
      pasos: [
        { pieza: 'casillas/candidata', texto: 'La 9 está en el grupo 1, en la casilla 2.' },
        {
          pieza: 'mascara',
          texto:
            'No hay ninguna vacía. Con el grupo lleno, alguna clave ha podido pasar de largo, y así fue con la 59.',
        },
        {
          pieza: 'control/borrada',
          texto: 'Por eso no se escribe 80. Se escribe fe, que es el byte de una borrada.',
        },
        {
          pieza: 'control/borrada',
          texto:
            'Se busca la 59. Al preguntar por las vacías se compara con 80, y fe no lo es. La máscara es cero, así que se sigue.',
        },
        { pieza: 'casillas/candidata', texto: 'En el grupo 2 está la 59.' },
      ],
    },
    {
      id: 'vaciar-sin-mirar',
      titulo: 'Perder una clave',
      pasos: [
        {
          pieza: 'control/vacia',
          texto: 'Al quitar la 9 se ha escrito 80, sin mirar si el grupo estaba lleno.',
        },
        { pieza: 'mascara', texto: 'Se busca la 59. En el grupo 1 ningún byte es 67.' },
        {
          pieza: 'control/vacia',
          texto:
            'Se pregunta por las vacías y ahora sale un uno. La búsqueda acaba aquí y dice que la 59 no está. Sigue en el grupo 2, y ya no se la encuentra.',
        },
      ],
    },
    {
      id: 'ocupar-una-borrada',
      titulo: 'Ocupar una borrada',
      pasos: [
        {
          pieza: 'control/vacia',
          texto:
            'La 66 quiere el grupo 1. Se ha buscado en él y, como no tenía vacías, también en el 2. No está.',
        },
        {
          pieza: 'control/borrada',
          texto:
            'Para meterla se empieza otra vez por el 1. Sirve cualquier casilla sin clave, y hay una, la borrada.',
        },
        {
          pieza: 'control/con-clave',
          texto: 'La 66 se queda con ella. Su byte pasa de fe a 72, y hay una borrada menos.',
        },
      ],
    },
  ],
};

export default lamina;
