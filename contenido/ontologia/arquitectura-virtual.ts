import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-virtual',
  nombre: 'arquitectura virtual',
  ingles: 'virtual architecture',
  variantes: ['arquitecturas virtuales', 'compute_89', 'virtual architecture'],
  necesidad:
    'Las instrucciones cambian de una generación de GPU a otra. Si el compilador escribiera solo las de una, el programa no serviría para las siguientes.',
  definicion:
    'Un conjunto de cosas que se le pueden pedir a una GPU, con un nombre como `compute_89`. El compilador escribe PTX para una de ellas, y ese PTX vale para cualquier GPU real que sepa hacerlas.',
  frontera:
    'No es ningún aparato, y nadie ejecuta sus instrucciones. Antes hay que traducirlas a las de una arquitectura real.',
  falsosAmigos: [
    {
      palabra: 'máquina virtual',
      idioma: 'es',
      aclaracion:
        'Una máquina virtual ejecuta un programa. Aquí no se ejecuta nada, solo se sabe qué se puede pedir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arquitectura-real',
      vinculo: 'se-distingue-de',
      explicacion: 'La virtual dice lo que el programa necesita, y la real, qué instrucciones se escriben.',
    },
    {
      termino: 'representacion-intermedia',
      vinculo: 'presupone',
      explicacion: 'El PTX que se escribe para ella hace de lenguaje intermedio entre CUDA y la GPU.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-nvcc-driver-13-5', lugar: '§5.4, pág. 58' }],
});
