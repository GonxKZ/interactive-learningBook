import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MMAP = '03-especificacion-2025-man-man2_mmap';

const texto = `struct particula *caja = mmap(NULL, 4 * sizeof(struct particula),
                              PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
if (caja == MAP_FAILED) {
    perror("mmap");
    return 1;
}
`;

const diseccion: Diseccion = {
  id: 'dis-mmap',
  titulo: 'Los seis argumentos de mmap',
  pregunta: '¿Qué se le pide a `mmap` con cada argumento, y qué devuelve?',
  gramatica: 'c',
  texto,
  seLee:
    'Elige tú la dirección. Quiero ver los primeros 32 bytes de este archivo como cuatro partículas, para leerlas y escribirlas, y que lo que escriba llegue al archivo.',
  tramos: {
    resultado: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 23 }],
    llamada: [{ linea: 1, columna: 26, lineaFinal: 2, columnaFinal: 73 }],
    'llamada/direccion': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 35 }],
    'llamada/longitud': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 65 }],
    'llamada/permisos': [{ linea: 2, columna: 31, lineaFinal: 2, columnaFinal: 53 }],
    'llamada/clase': [{ linea: 2, columna: 55, lineaFinal: 2, columnaFinal: 65 }],
    'llamada/archivo': [{ linea: 2, columna: 67, lineaFinal: 2, columnaFinal: 69 }],
    'llamada/desplazamiento': [{ linea: 2, columna: 71, lineaFinal: 2, columnaFinal: 72 }],
    fallo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 23 }],
  },
  piezas: [
    {
      id: 'resultado',
      padre: null,
      nombre: '`caja`, lo que devuelve',
      categoria: 'implementacion',
      queEs:
        'La dirección donde empieza la [[proyeccion-de-memoria|proyección]], lista para usarla como un array.',
      porQue:
        '`mmap` no sabe qué hay en el archivo y devuelve un `void *`. El programa decide que son partículas al guardarlo en este puntero.',
      detalle: [
        'Es siempre múltiplo del tamaño de página.',
        'La proyección dura hasta `munmap` o hasta que el proceso termina, aunque se cierre el descriptor.',
      ],
      termino: 'proyeccion-de-memoria',
      cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'implementacion',
      queEs: 'Pide un tramo de direcciones que lleven a un trozo de un archivo.',
      porQue:
        'Con ella los datos del archivo se usan donde ya están, en los marcos de la [[cache-de-paginas|caché de páginas]], sin copiarlos a otro sitio.',
      detalle: [
        'Vuelve sin haber leído nada. Las páginas se unen a sus marcos una a una, con un [[fallo-de-pagina|fallo de página]], cuando se tocan.',
      ],
      cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/direccion',
      padre: 'llamada',
      nombre: 'Dónde',
      categoria: 'implementacion',
      queEs: 'La dirección que se prefiere. Con `NULL` la elige el sistema operativo.',
      porQue:
        'Casi nunca importa dónde caiga. Una dirección distinta de cero es solo una sugerencia, salvo con `MAP_FIXED`, que reemplaza lo que hubiera ahí.',
      cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/longitud',
      padre: 'llamada',
      nombre: 'Cuánto',
      categoria: 'implementacion',
      queEs: 'Cuántos bytes. Aquí, 4 partículas de 8 bytes, 32.',
      porQue: 'El archivo puede ser enorme y hacer falta solo un trozo.',
      detalle: [
        'Se proyectan páginas enteras, así que estos 32 bytes ocupan una página de direcciones.',
        'Con 0, la llamada falla. Por eso un archivo vacío no se puede proyectar.',
      ],
      cita: { recurso: MMAP, lugar: 'DESCRIPTION y BUGS' },
    },
    {
      id: 'llamada/permisos',
      padre: 'llamada',
      nombre: 'Para qué',
      categoria: 'implementacion',
      queEs:
        'Lo que se podrá hacer con esas páginas. Leer es 1 y escribir, 2, y `|` junta los dos bits en un 3.',
      porQue:
        'Los permisos acaban en las entradas de la tabla de páginas, y el procesador los comprueba en cada acceso.',
      sinElla: 'Sin `PROT_WRITE`, la primera escritura en `caja` acaba en `SIGSEGV`.',
      detalle: [
        'No pueden contradecir la forma en que se abrió el archivo. Para escribir en una proyección compartida hay que haberlo abierto con `O_RDWR`.',
      ],
      cita: { recurso: MMAP, lugar: 'DESCRIPTION y ERRORS' },
    },
    {
      id: 'llamada/clase',
      padre: 'llamada',
      nombre: 'Compartida o privada',
      categoria: 'implementacion',
      queEs:
        'Con `MAP_SHARED`, lo que se escribe llega al archivo y lo ven los demás. Con `MAP_PRIVATE` se queda en una copia.',
      porQue:
        'Son dos usos opuestos, y por eso hay que elegir uno. Si no se pone ninguno de los dos, la llamada falla.',
      detalle: [
        'Es también el sitio de las demás banderas, que se añaden con `|`. `MAP_ANONYMOUS` pide memoria sin archivo.',
      ],
      termino: 'copia-en-escritura',
      cita: { recurso: MMAP, lugar: 'The flags argument' },
    },
    {
      id: 'llamada/archivo',
      padre: 'llamada',
      nombre: 'De qué archivo',
      categoria: 'implementacion',
      queEs: 'El [[descriptor-de-archivo|descriptor]] del archivo abierto. Con `MAP_ANONYMOUS` se pone −1.',
      porQue:
        'La proyección guarda su propia referencia al archivo, así que después se puede llamar a `close`.',
      termino: 'descriptor-de-archivo',
      cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/desplazamiento',
      padre: 'llamada',
      nombre: 'Desde dónde',
      categoria: 'implementacion',
      queEs: 'En qué byte del archivo empieza la proyección.',
      porQue:
        'Permite proyectar el final de un archivo enorme sin pasar por el principio. Tiene que ser múltiplo del tamaño de página, porque lo que se une son páginas.',
      cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
    },
    {
      id: 'fallo',
      padre: null,
      nombre: 'La comprobación',
      categoria: 'implementacion',
      queEs: 'Mira si ha fallado. `MAP_FAILED` es la dirección −1.',
      porQue:
        '`mmap` puede fallar porque los permisos no cuadran, porque el archivo no admite proyecciones o porque no queda sitio.',
      sinElla:
        'El programa sigue con un puntero que no lleva a ninguna parte y muere en el primer acceso. Comparar con `NULL` no sirve, porque −1 no es cero.',
      cita: { recurso: MMAP, lugar: 'RETURN VALUE' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'llamada/direccion',
      hacia: 'resultado',
      explicacion: 'Con `NULL`, el sistema operativo elige la dirección que se devuelve.',
    },
    {
      tipo: 'describe',
      desde: 'llamada/longitud',
      hacia: 'resultado',
      explicacion: 'Dice cuántos bytes hay a partir de `caja` que sean de la proyección.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'resultado',
      explicacion: 'Devuelve la dirección donde empieza el tramo.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/permisos',
      hacia: 'resultado',
      explicacion: 'Decide si por `caja` se puede escribir o solo leer.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/clase',
      hacia: 'llamada/archivo',
      explicacion: 'Decide si el archivo se entera de lo que se escriba.',
    },
    {
      tipo: 'describe',
      desde: 'llamada/desplazamiento',
      hacia: 'llamada/archivo',
      explicacion: 'Dice en qué punto del archivo empieza el trozo.',
    },
    {
      tipo: 'protege',
      desde: 'fallo',
      hacia: 'resultado',
      explicacion: 'Impide usar la dirección si la llamada ha fallado.',
    },
  ],
  recorridos: [
    {
      id: 'que-se-pide',
      titulo: 'Lo que se pide, en orden',
      pasos: [
        { pieza: 'llamada/archivo', texto: 'Quiero ver este archivo, que ya está abierto.' },
        { pieza: 'llamada/desplazamiento', texto: 'Desde su primer byte.' },
        { pieza: 'llamada/longitud', texto: 'Hasta completar cuatro partículas.' },
        { pieza: 'llamada/permisos', texto: 'Voy a leer y a escribir.' },
        { pieza: 'llamada/clase', texto: 'Lo que escriba tiene que llegar al archivo.' },
        { pieza: 'llamada/direccion', texto: 'Me da igual en qué direcciones.' },
        {
          pieza: 'fallo',
          texto: 'Antes de usar el puntero, se mira si la llamada ha podido con todo eso.',
        },
        { pieza: 'resultado', texto: 'Desde aquí, `caja[2].x` es un entero del archivo.' },
      ],
    },
  ],
  fuentes: [{ recurso: MMAP, lugar: 'DESCRIPTION, RETURN VALUE, ERRORS y BUGS' }],
};

export default diseccion;
