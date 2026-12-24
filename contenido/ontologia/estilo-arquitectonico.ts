import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estilo-arquitectonico',
  nombre: 'estilo de arquitectura',
  ingles: 'architectural style',
  variantes: ['estilos de arquitectura', 'estilo arquitectónico', 'estilos arquitectónicos'],
  necesidad:
    'En un dibujo con cajas y flechas no se sabe qué está permitido. Dos personas pueden mirarlo y entender dos sistemas distintos.',
  definicion:
    'Lista de los componentes y de los conectores que se pueden usar en un sistema, con las reglas para combinarlos.',
  frontera:
    'Los sistemas de verdad mezclan varios. Un componente de una tubería puede estar hecho por dentro en capas.',
  falsosAmigos: [
    {
      palabra: 'patrón de diseño',
      idioma: 'es',
      aclaracion:
        'Un patrón resuelve un problema de unas cuantas clases. Un estilo dice cómo se hablan todas las piezas del sistema.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'tuberias-y-filtros', vinculo: 'se-distingue-de', explicacion: 'Es uno de los estilos.' },
  ],
  citas: [
    { recurso: '16_pap_1994_garlan_shaw_introduction_to_software_architecture', lugar: 'p. 6 (PDF 9)' },
  ],
});
