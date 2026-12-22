import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const LD = '06-2026-gnu-ld-linker-manual';

const texto = `.data : {
  datos_inicio = .;
  *(.data*)
  . = ALIGN(4);
  datos_fin = .;
} > SRAM AT > FLASH

datos_en_flash = LOADADDR(.data);
`;

const diseccion: Diseccion = {
  id: 'dis-seccion-data',
  titulo: 'La línea de las dos direcciones',
  pregunta: '¿Qué dice cada trozo de la sección `.data` del guion?',
  gramatica: 'txt',
  texto,
  seLee:
    'En la sección punto data, apunta dónde empieza, mete las variables con valor de todos los archivos, avanza hasta un múltiplo de cuatro y apunta dónde acaba. Vive en la SRAM y se guarda en la flash. Y apunta también en qué dirección de la flash se ha guardado.',
  tramos: {
    seccion: [{ linea: 1, columna: 1, lineaFinal: 6, columnaFinal: 20 }],
    'seccion/nombre': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    'seccion/principio': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 20 }],
    'seccion/recoge': [{ linea: 3, columna: 3, lineaFinal: 3, columnaFinal: 12 }],
    'seccion/alinear': [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 16 }],
    'seccion/final': [{ linea: 5, columna: 3, lineaFinal: 5, columnaFinal: 17 }],
    'seccion/donde-vive': [{ linea: 6, columna: 3, lineaFinal: 6, columnaFinal: 9 }],
    'seccion/donde-viaja': [{ linea: 6, columna: 10, lineaFinal: 6, columnaFinal: 20 }],
    copia: [{ linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 34 }],
  },
  piezas: [
    {
      id: 'seccion',
      padre: null,
      nombre: 'La sección de salida `.data`',
      categoria: 'implementacion',
      queEs: 'Todo lo que va de la llave que abre a la última palabra. Describe una sección del ejecutable.',
      porQue: 'Dice qué se mete en ella, en qué memoria vive y en cuál se guarda.',
    },
    {
      id: 'seccion/nombre',
      padre: 'seccion',
      nombre: '`.data`',
      categoria: 'implementacion',
      queEs: 'El nombre que tendrá la sección en el ejecutable.',
      porQue:
        'Con él la nombra después `LOADADDR`. Se llama igual que las secciones que recoge, pero podría llamarse de otra manera.',
    },
    {
      id: 'seccion/principio',
      padre: 'seccion',
      nombre: '`datos_inicio = .;`',
      categoria: 'implementacion',
      queEs: 'Crea un nombre en la dirección en la que está el enlazador, que es donde empieza la sección.',
      porQue: 'El arranque lo usa para saber dónde tiene que empezar a escribir.',
      sinElla: 'Al compilar el arranque no faltaría nada, y al enlazar sí: `undefined symbol: datos_inicio`.',
    },
    {
      id: 'seccion/recoge',
      padre: 'seccion',
      nombre: '`*(.data*)`',
      categoria: 'implementacion',
      queEs: 'De cualquier archivo compilado, todas las secciones cuyo nombre empiece por `.data`.',
      porQue: 'Mete aquí las variables con valor de todo el programa. La caja viene de `caja.o`.',
      sinElla: 'Las variables irían a parar a donde le pareciera al enlazador.',
    },
    {
      id: 'seccion/alinear',
      padre: 'seccion',
      nombre: '`. = ALIGN(4);`',
      categoria: 'implementacion',
      queEs: 'Mueve el punto hasta el siguiente múltiplo de 4.',
      porQue:
        'El bucle del arranque copia de cuatro en cuatro bytes. Así el final también cae en un múltiplo de 4.',
      sinElla: 'Si la última variable fuera un `char`, el bucle copiaría hasta tres bytes de más.',
    },
    {
      id: 'seccion/final',
      padre: 'seccion',
      nombre: '`datos_fin = .;`',
      categoria: 'implementacion',
      queEs: 'Otro nombre, en la primera dirección que ya no es de la sección.',
      porQue: 'El bucle para al llegar aquí. No hace falta saber cuántas variables hay.',
    },
    {
      id: 'seccion/donde-vive',
      padre: 'seccion',
      nombre: '`> SRAM`',
      categoria: 'implementacion',
      queEs: 'La memoria en la que está la sección con el programa en marcha.',
      porQue: 'Es la VMA. `paso` y `main` llevan estas direcciones dentro de sus instrucciones.',
      termino: 'vma',
    },
    {
      id: 'seccion/donde-viaja',
      padre: 'seccion',
      nombre: '`AT > FLASH`',
      categoria: 'implementacion',
      queEs: 'La memoria en la que se carga la sección, detrás de lo que ya haya.',
      porQue: 'Es la LMA. La SRAM se borra al apagar, y estos bytes tienen que seguir ahí.',
      sinElla: 'La dirección de carga sería la misma que la otra, una dirección de la SRAM.',
      termino: 'lma',
      cita: { recurso: LD, lugar: '§3.6.8.2, p. 85' },
    },
    {
      id: 'copia',
      padre: null,
      nombre: '`datos_en_flash = LOADADDR(.data);`',
      categoria: 'implementacion',
      queEs: 'Un nombre en la LMA de `.data`, 0x080000E4 en este programa.',
      porQue:
        'El arranque copia desde aquí. Preguntar la dirección es más seguro que suponer que la copia va detrás de las instrucciones.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'copia',
      hacia: 'seccion/donde-viaja',
      explicacion: 'Sin `AT > FLASH`, `LOADADDR` devolvería la misma dirección de la SRAM.',
    },
    {
      tipo: 'alimenta',
      desde: 'copia',
      hacia: 'seccion/principio',
      explicacion: 'El arranque copia desde la primera hasta la segunda.',
    },
    {
      tipo: 'necesita',
      desde: 'seccion/final',
      hacia: 'seccion/alinear',
      explicacion: 'Va detrás para que la dirección que apunta sea un múltiplo de 4.',
    },
    {
      tipo: 'apunta',
      desde: 'copia',
      hacia: 'seccion/nombre',
      explicacion: '`LOADADDR` busca la sección por este nombre.',
    },
    {
      tipo: 'alimenta',
      desde: 'seccion/recoge',
      hacia: 'seccion/alinear',
      explicacion:
        'De lo que midan las variables depende cuántos bytes haya que saltar. Con la caja, ninguno.',
    },
    {
      tipo: 'apunta',
      desde: 'seccion/principio',
      hacia: 'seccion/donde-vive',
      explicacion: 'El punto lleva la cuenta en la SRAM, así que el nombre es una dirección de la SRAM.',
    },
  ],
  recorridos: [
    {
      id: 'los-treinta-y-dos-bytes',
      titulo: 'Dónde está cada vez la caja',
      pasos: [
        {
          pieza: 'seccion/recoge',
          texto: 'La caja sale de `caja.o`. Son 32 bytes con las cuatro casillas y los cuatro sentidos.',
        },
        {
          pieza: 'seccion/donde-viaja',
          texto: 'Se graban en la flash, en `0x080000E4`. Ahí siguen aunque se vaya la corriente.',
        },
        {
          pieza: 'copia',
          texto: 'El arranque pregunta por esa dirección y empieza a leer en ella.',
        },
        {
          pieza: 'seccion/principio',
          texto: 'Lo que lee lo escribe desde `0x20000000`, en la SRAM.',
        },
        {
          pieza: 'seccion/final',
          texto: 'En `0x20000020` se para. Ha copiado ocho palabras.',
        },
        {
          pieza: 'seccion/donde-vive',
          texto: 'Cuando `paso` busca la caja, la busca en la SRAM, y ya está allí.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: LD, lugar: '§3.6, pp. 74-86' }],
};

export default diseccion;
