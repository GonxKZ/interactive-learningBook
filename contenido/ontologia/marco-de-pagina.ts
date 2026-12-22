import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marco-de-pagina',
  nombre: 'marco de página',
  ingles: 'page frame',
  variantes: ['marcos de página', 'page frame', 'page frames', 'marco físico'],
  necesidad:
    'Una misma [[pagina|página]] puede estar hoy en un sitio de la RAM, mañana en otro y pasado en ninguno. Hay que poder hablar del sitio sin hablar de lo que tiene dentro.',
  definicion:
    'Trozo de memoria física del tamaño de una página, alineado a ese tamaño. Se nombra por su número, que es su [[direccion-fisica|dirección física]] dividida entre el tamaño de página, y que Linux llama PFN.',
  frontera:
    'Un marco puede ser de varias páginas a la vez, de procesos distintos o del mismo, y entonces lo que se escribe por una se lee por las otras. También puede no ser de ninguna, si está libre o lo usa el propio sistema operativo.',
  falsosAmigos: [
    {
      palabra: 'marco de llamada',
      idioma: 'es',
      aclaracion: 'Es la parte de la pila que usa una función. En inglés las dos cosas se llaman *frame*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pagina',
      vinculo: 'se-distingue-de',
      explicacion: 'Miden lo mismo. Una está en el espacio de un proceso y el otro, en la RAM.',
    },
    {
      termino: 'direccion-fisica',
      vinculo: 'presupone',
      explicacion: 'Su número son los bits altos de la dirección física de todos sus bytes.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: 'introducción' },
    { recurso: '03-especificacion-2025-linux-page-tables', lugar: '«Page Tables», cuarto y quinto párrafos' },
  ],
});
