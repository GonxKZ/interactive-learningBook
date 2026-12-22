import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DUARTE: Cita = {
  recurso: '03-guia_curso-2009-duarte-pagecache',
  lugar: 'los dos dibujos de `render`',
};
const MMAP: Cita = { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'DESCRIPTION' };
const CACHE: Cita = { recurso: '03-especificacion-2025-kdoc-mm_page_cache', lugar: 'Page Cache' };
const VM: Cita = { recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm', lugar: 'dirty_expire_centisecs' };

const lamina: Lamina = {
  id: 'lam-read-frente-a-mmap',
  titulo: 'El mismo archivo, leído y proyectado',
  pregunta: '¿Cuántas veces están en la memoria los bytes de un archivo, y quién puede tocarlos?',
  omite: [
    'Las tablas de páginas tienen cuatro niveles y aquí se ve solo el último, el que lleva a los marcos.',
    'Entre la caché y el disco hay más capas, la del sistema de archivos y la que ordena las peticiones al aparato.',
    'Un archivo real tiene miles de páginas. Este tiene tres para que se puedan contar.',
  ],
  fuentes: [DUARTE, MMAP, CACHE, VM],
  piezas: [
    {
      id: 'disco',
      padre: null,
      nombre: 'El disco',
      categoria: 'implementacion',
      queEs: 'El sitio donde el archivo sigue estando al apagar la máquina.',
      porQue: 'La memoria principal se borra sin corriente y es mucho más pequeña.',
      sinElla:
        'La caché de páginas no tendría de dónde leer ni dónde guardar. Un archivo de `/tmp` en la memoria vive así, y desaparece al apagar.',
      capitulo: 'sistemas-de-archivos',
    },
    {
      id: 'disco/archivo',
      padre: 'disco',
      nombre: 'Las páginas del archivo',
      categoria: 'implementacion',
      queEs: 'Los bytes del archivo, en trozos de 4096.',
      porQue: 'El sistema operativo pide y escribe páginas enteras, aunque el programa quiera un solo byte.',
      familia: { cuantas: 3, seDistinguenPor: 'su número de página dentro del archivo' },
      cifras: [
        {
          nombre: 'Leer una página al azar',
          valor: '128 µs',
          categoria: 'observacion',
          matiz: 'mediana de 2000 lecturas en el SSD de estas pruebas, con la máquina ocupada',
        },
      ],
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'La caché de páginas',
      ingles: 'page cache',
      categoria: 'implementacion',
      queEs: 'Marcos de la memoria con páginas de archivos. No son de ningún proceso.',
      porQue:
        'Los programas vuelven a los mismos archivos y el disco es lento. Guardarlos aquí sirve al que los leyó y a todos los demás.',
      sinElla:
        'Cada lectura iría al disco, y dos programas que usan la misma biblioteca tendrían dos copias de ella.',
      detalle: [
        'Crece con la memoria que nadie usa y encoge cuando un programa la necesita.',
        'La muerte de un proceso no le quita nada. Un corte de luz, todo.',
      ],
      termino: 'cache-de-paginas',
      cita: CACHE,
    },
    {
      id: 'cache/limpia',
      padre: 'cache',
      nombre: 'Una página limpia',
      ingles: 'clean page',
      categoria: 'implementacion',
      queEs: 'Una página que es igual que la del disco.',
      porQue: 'Se puede tirar en cualquier momento, porque basta con volver a leerla.',
    },
    {
      id: 'cache/sucia',
      padre: 'cache',
      nombre: 'Una página sucia',
      ingles: 'dirty page',
      categoria: 'implementacion',
      queEs: 'Una página que alguien ha cambiado y el disco todavía no tiene.',
      porQue:
        'Escribir en el disco cada byte en el momento obligaría al programa a esperar milisegundos. Así se escribe una vez lo que ha cambiado muchas.',
      detalle: [
        'Con un solo byte distinto, la página entera cuenta como sucia y se escribe entera.',
        'Antes de vaciar su marco hay que escribirla.',
      ],
      cifras: [
        {
          nombre: 'Edad a la que se escribe',
          valor: '30 s',
          categoria: 'observacion',
          matiz: 'valor de `dirty_expire_centisecs` en esta máquina',
          cita: VM,
        },
      ],
    },
    {
      id: 'lector',
      padre: null,
      nombre: 'Un proceso que usa `read`',
      categoria: 'implementacion',
      queEs: 'Lee el archivo a trozos en un array suyo.',
      porQue: 'Es la forma más sencilla, y vale también para lo que no es un archivo, como una tubería.',
    },
    {
      id: 'lector/bufer',
      padre: 'lector',
      nombre: 'Su búfer',
      categoria: 'implementacion',
      queEs: 'Un marco de la memoria del proceso con una copia de la página.',
      porQue: 'El programa quiere sus propios bytes, que pueda cambiar sin que nadie más lo note.',
      sinElla: '`read` no tendría dónde dejar lo que copia.',
      detalle: ['Mientras existe, los mismos bytes están dos veces en la RAM.'],
      cita: DUARTE,
    },
    {
      id: 'copiar',
      padre: null,
      nombre: 'La copia de `read`',
      categoria: 'implementacion',
      queEs: 'El trozo del sistema operativo que pasa los bytes de la caché al búfer.',
      porQue:
        'Los programas no pueden tocar la memoria del sistema operativo, así que alguien con permiso tiene que llevarles los bytes.',
      sinElla: 'El búfer se quedaría como estaba.',
      cifras: [
        {
          nombre: 'Una llamada que copia una página',
          valor: '1,3 µs',
          categoria: 'observacion',
          matiz: 'con la página en la caché y la máquina ocupada, contando la entrada y la salida',
        },
      ],
      cita: DUARTE,
    },
    {
      id: 'proyector',
      padre: null,
      nombre: 'Un proceso que usa `mmap`',
      categoria: 'implementacion',
      queEs: 'Tiene el archivo puesto en sus direcciones y lo usa como un array.',
      porQue: 'Se ahorra la copia y una llamada al sistema por cada trozo.',
    },
    {
      id: 'proyector/tramo',
      padre: 'proyector',
      nombre: 'La proyección',
      ingles: 'memory mapping',
      categoria: 'implementacion',
      queEs: 'Un tramo de sus direcciones que corresponde al archivo.',
      porQue: 'El programa necesita una dirección para poder escribir `p[i]`.',
      sinElla: 'Tocar esas direcciones acabaría en `SIGSEGV`.',
      detalle: ['Crearla no lee nada. Las páginas llegan una a una, cuando se tocan.'],
      termino: 'proyeccion-de-memoria',
      cita: MMAP,
    },
    {
      id: 'proyector/tabla',
      padre: 'proyector',
      nombre: 'Su tabla de páginas',
      ingles: 'page table',
      categoria: 'implementacion',
      queEs: 'Dice a qué marco lleva cada página de la proyección y qué se puede hacer con ella.',
      porQue:
        'Es lo que permite que dos procesos lleguen al mismo marco con direcciones distintas, y sin que el programa se entere.',
      sinElla: 'El procesador no sabría a qué marco ir.',
      termino: 'tabla-de-paginas',
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'proyector/copia',
      padre: 'proyector',
      nombre: 'La copia de la proyección privada',
      categoria: 'implementacion',
      queEs: 'Un marco nuevo con una página que era del archivo y ya es solo de este proceso.',
      porQue:
        'Con `MAP_PRIVATE`, lo que el proceso escribe no lo puede ver nadie más. Se copia una sola vez, en la primera escritura en cada página.',
      detalle: [
        'Al dejar de corresponder al archivo se vuelve una página anónima, y para salir de la RAM necesita el espacio de intercambio.',
      ],
      termino: 'copia-en-escritura',
      cita: { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'MAP_PRIVATE' },
    },
    {
      id: 'repaso',
      padre: null,
      nombre: 'El repaso de lo sucio',
      ingles: 'writeback',
      categoria: 'implementacion',
      queEs: 'Unos hilos del sistema operativo que escriben en el disco las páginas sucias.',
      porQue: 'Alguien tiene que acordarse de lo que falta por escribir, porque el programa ya no espera.',
      sinElla:
        'Lo escrito solo llegaría al disco cuando un programa llamase a `fsync`, y lo demás se perdería al apagar.',
      cifras: [
        {
          nombre: 'Cada cuánto despiertan',
          valor: '5 s',
          categoria: 'observacion',
          matiz: 'valor de `dirty_writeback_centisecs` en esta máquina',
          cita: {
            recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm',
            lugar: 'dirty_writeback_centisecs',
          },
        },
      ],
      capitulo: 'sobrevivir-a-un-apagon',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'disco/archivo',
      hacia: 'cache/limpia',
      explicacion: 'La primera vez que alguien pide la página, el disco la escribe en un marco de la caché.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache/limpia',
      hacia: 'copiar',
      explicacion: '`read` copia siempre desde la caché, también cuando acaba de llegar del disco.',
    },
    {
      tipo: 'copia',
      desde: 'copiar',
      hacia: 'lector/bufer',
      explicacion: 'Deja en el búfer los bytes pedidos. Si se vuelve a llamar, se vuelven a copiar.',
    },
    {
      tipo: 'necesita',
      desde: 'proyector/tramo',
      hacia: 'proyector/tabla',
      explicacion: 'Una dirección de la proyección no lleva a ninguna parte sin su entrada en la tabla.',
    },
    {
      tipo: 'apunta',
      desde: 'proyector/tabla',
      hacia: 'cache/limpia',
      explicacion: 'La entrada lleva al marco de la caché. No hay otra copia de los bytes.',
    },
    {
      tipo: 'apunta',
      desde: 'proyector/tabla',
      hacia: 'cache/sucia',
      explicacion:
        'La entrada empieza sin permiso de escritura. La primera vez que se escribe por una proyección compartida hay un fallo, y el sistema operativo da el permiso y apunta que la página está sucia.',
    },
    {
      tipo: 'apunta',
      desde: 'proyector/tabla',
      hacia: 'proyector/copia',
      explicacion:
        'Tras la primera escritura en una proyección privada, la entrada deja de llevar a la caché y lleva a la copia.',
    },
    {
      tipo: 'copia',
      desde: 'cache/limpia',
      hacia: 'proyector/copia',
      explicacion: 'La copia se hace de lo que haya en la caché en ese momento, la página entera.',
    },
    {
      tipo: 'espera',
      desde: 'repaso',
      hacia: 'cache/sucia',
      explicacion: 'Deja que cumpla un plazo antes de escribirla, por si cambia más veces.',
    },
    {
      tipo: 'alimenta',
      desde: 'repaso',
      hacia: 'disco/archivo',
      explicacion:
        'Escribe la página en el sitio que le toca en el archivo, y la página vuelve a estar limpia.',
    },
  ],
  recorridos: [
    {
      id: 'con-read',
      titulo: 'Leer una página con read',
      pasos: [
        {
          pieza: 'lector',
          texto: 'El proceso llama a `read` y se queda esperando.',
        },
        {
          pieza: 'disco/archivo',
          texto: 'La página no estaba en la memoria, así que se le pide al disco.',
        },
        {
          pieza: 'cache/limpia',
          texto: 'El disco la deja en un marco de la caché. Este viaje solo se hace la primera vez.',
        },
        {
          pieza: 'copiar',
          texto: 'El sistema operativo copia los bytes. Este se hace siempre.',
        },
        {
          pieza: 'lector/bufer',
          texto: 'Los bytes están ahora dos veces en la RAM, y `read` vuelve.',
        },
      ],
    },
    {
      id: 'con-mmap',
      titulo: 'Leer la misma página con mmap',
      pasos: [
        {
          pieza: 'proyector/tramo',
          texto: 'El programa lee `p[0]`, una dirección como cualquier otra.',
        },
        {
          pieza: 'proyector/tabla',
          texto: 'La entrada está vacía, y el procesador se detiene con un fallo de página.',
        },
        {
          pieza: 'cache/limpia',
          texto:
            'El sistema operativo encuentra la página en la caché y apunta su marco en la tabla. Los bytes no se mueven.',
        },
        {
          pieza: 'proyector/tramo',
          texto:
            'La instrucción se repite y encuentra el dato. Las siguientes ya no pasan por el sistema operativo.',
        },
      ],
    },
    {
      id: 'escribir',
      titulo: 'Lo que tarda un byte en llegar al disco',
      pasos: [
        {
          pieza: 'proyector/tramo',
          texto: 'El programa escribe `p[5000] = 7` en una proyección compartida.',
        },
        {
          pieza: 'proyector/tabla',
          texto:
            'La entrada no permite escribir todavía. En el fallo, el sistema operativo da el permiso y apunta que la página está sucia.',
        },
        {
          pieza: 'cache/sucia',
          texto:
            'El byte cambia en la caché. Quien lea el archivo desde ahora ve un 7, y el disco no sabe nada.',
        },
        {
          pieza: 'repaso',
          texto: 'Pasan los segundos. Si se va la luz ahora, el 7 se pierde.',
        },
        {
          pieza: 'disco/archivo',
          texto:
            'La página entera se escribe en el disco. Con `msync`, el programa habría esperado hasta aquí.',
        },
      ],
    },
  ],
};

export default lamina;
