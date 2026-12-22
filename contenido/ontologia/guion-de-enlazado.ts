import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'guion-de-enlazado',
  nombre: 'guion de enlazado',
  ingles: 'linker script',
  variantes: ['script de enlazado'],
  necesidad:
    'El enlazador sabe juntar archivos compilados, pero no sabe qué memorias tiene el chip ni dónde empiezan. En un ordenador da igual, porque todos los programas se colocan de la misma manera. En un microcontrolador, cada modelo es distinto.',
  definicion:
    'Archivo de texto que le dice al enlazador qué memorias hay, a cuál va cada sección y en qué orden, y qué nombres tiene que crear con las direcciones que resulten.',
  frontera:
    'El enlazador se lo cree todo. Si el guion dice que hay 16 KiB de SRAM y hay 8, enlaza igual. Siempre se usa uno: si no se le da ninguno, el enlazador de GNU usa el que lleva dentro.',
  falsosAmigos: [
    {
      palabra: 'script',
      idioma: 'en',
      aclaracion:
        'No es una lista de órdenes que se ejecuten una detrás de otra, como un guion de la terminal. Describe cómo tiene que quedar el resultado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'seccion',
      vinculo: 'presupone',
      explicacion: 'Es lo que reparte.',
    },
    {
      termino: 'mapa-de-direcciones-fisicas',
      vinculo: 'presupone',
      explicacion: 'Las regiones de `MEMORY` son las del mapa del chip, copiadas a mano.',
    },
  ],
  citas: [
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
    { recurso: 'memfault-2019-linker-scripts', lugar: 'Complete Linker Script' },
  ],
});
