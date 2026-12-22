import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 8,
  creencia:
    'La memoria virtual es el trozo de disco que el ordenador usa como si fuera RAM, una especie de caché de repuesto.',
  porQueConvence:
    'La primera vez que casi todos leemos «memoria virtual» es en una ventana que pregunta cuánto disco se le puede dedicar, o en un aviso de que el ordenador va lento porque se está quedando sin memoria. Con esa pista, el nombre y el disco parecen la misma cosa. Además es verdad que las páginas que no caben pueden acabar en el disco, y que la idea nació en el Atlas para juntar una memoria rápida y otra lenta.',
  reto: {
    situacion:
      'Una máquina con 32 GB de RAM y un archivo de intercambio de 8 GB. Este programa pide con `mmap` un terabyte de memoria, 25 veces más que las dos cosas juntas. Después escribe un byte al principio y otro al final. Antes y después lee en `/proc/self/status` cuántas direcciones tiene, cuánta RAM ocupa y cuánto tiene en el disco.',
    pregunta: '¿Qué pasa?',
    opciones: [
      {
        texto: 'No puede ser: `mmap` falla y el programa termina con un 1',
        razonamiento:
          'Es lo que saldría si la memoria virtual fuera la suma de la RAM y el disco. No llega, así que se niega.',
        ocurriria: { clase: 'termina-con', codigo: 1 },
      },
      {
        texto: 'Funciona, y lo que no cabe en la RAM se va al disco',
        razonamiento:
          'Es el mito tal cual. Si pides más de lo que hay, el sistema tendrá que poner el resto en alguna parte.',
        ocurriria: { clase: 'exito', salida: { patron: '^disco nuevo: [1-9]\\d* KiB$' } },
      },
      {
        texto: 'Funciona, gasta 8 KiB de RAM en datos y nada de disco',
        razonamiento:
          'Un terabyte de direcciones es un terabyte de números que se pueden usar. Memoria hace falta para las dos páginas en las que se ha escrito.',
        ocurriria: { clase: 'exito', salida: { patron: '^RAM nueva: 8 KiB\\ndisco nuevo: 0 KiB$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'memoria-virtual/terabyte', paso: 'ejecutar' },
  queHaPasado:
    'La llamada a `mmap` solo apunta en las notas del sistema operativo que ese terabyte de direcciones es del programa. No hay ningún marco detrás. Al escribir en `p[0]`, la MMU no encuentra la página y avisa, el núcleo pone un marco y la escritura se repite. Con el último byte pasa lo mismo. Dos páginas de 4 KiB son los 8 KiB. Aparte van las tablas que dicen dónde están esas dos páginas, otros 16 KiB en esta máquina, que se cuentan en el capítulo siguiente. El disco no ha intervenido porque no ha hecho falta. En la llamada, `MAP_NORESERVE` pide que no se aparte sitio de intercambio por si acaso. Sin ella, el núcleo se habría negado a una petición tan exagerada.',
  verdad:
    'La memoria virtual es la traducción que da a cada proceso su propio espacio de direcciones. El disco es uno de los sitios donde puede estar una página cuando no está en la RAM.',
  dondeSeRompe:
    'En creer que cada dirección necesita un sitio donde estar. Una dirección virtual es una línea de una tabla, y esa línea puede decir «en este marco», «en esta parte del disco», «en este archivo» o «en ninguna parte todavía». Tampoco es una caché. Una caché guarda copias de lo que está en otro sitio y, si la quitas, todo da el mismo resultado más despacio. Si quitas la traducción, los programas dejan de tener cada uno su espacio.',
  citas: [
    { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: '«Virtual Memory Primer»' },
    { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'MAP_NORESERVE' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.12' },
  ],
});
