import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puertos-y-adaptadores',
  nombre: 'puertos y adaptadores',
  ingles: 'ports and adapters',
  variantes: ['ports and adapters', 'arquitectura hexagonal', 'hexagonal architecture'],
  necesidad:
    'Las reglas del programa se han ido metiendo en las pantallas y en las consultas. Ya no se puede probar sin una persona delante ni una base de datos encendida.',
  definicion:
    'Manera de organizar una aplicación en la que por fuera solo tiene funciones pensadas para lo que se quiere hacer, los puertos, y cada aparato o programa se conecta con un adaptador que traduce.',
  frontera:
    'Sirve si las reglas se quedan dentro, y eso lo comprueba una prueba que usa los puertos sin ningún aparato. El hexágono del dibujo no quiere decir que haya seis de nada.',
  falsosAmigos: [
    {
      palabra: 'puerto de red',
      idioma: 'es',
      aclaracion:
        'Es un número que dice a qué proceso va un paquete. Aquí un puerto es un grupo de funciones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'adapter', vinculo: 'se-implementa-con', explicacion: 'Cada adaptador es uno.' },
    {
      termino: 'inyeccion-de-dependencias',
      vinculo: 'se-implementa-con',
      explicacion: 'Los puertos de salida se le dan a la aplicación al crearla.',
    },
  ],
  citas: [
    { recurso: '16_gui_2005_cockburn_hexagonal_architecture', lugar: '«Intent» y «Nature of the Solution»' },
  ],
});
