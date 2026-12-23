import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-de-maglev',
  nombre: 'hashing de Maglev',
  ingles: 'Maglev hashing',
  variantes: ['tabla de Maglev'],
  necesidad:
    'Cada balanceador reparte por su cuenta y no puede preguntar a los demás. Tienen que elegir el mismo servidor, darles a todos lo mismo y cambiar poco cuando falta uno.',
  definicion:
    'Manera de llenar una tabla de casillas en la que cada servidor tiene una lista con todas ellas, en un orden que sale de su nombre. Por turnos, cada uno se queda con la primera de su lista que siga libre.',
  frontera:
    'Entre el que más casillas tiene y el que menos hay una de diferencia como mucho. A cambio, cuando se quita un servidor cambian de dueño unas pocas que no eran suyas, y en el anillo no cambia ninguna.',
  falsosAmigos: [
    {
      palabra: 'hashing consistente',
      idioma: 'es',
      aclaracion:
        'Es el nombre de toda la familia. El anillo de Karger es otro, y reparte peor si la tabla es pequeña.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-hash',
      vinculo: 'se-implementa-con',
      explicacion: 'Con dos, del nombre de cada servidor salen la casilla en la que empieza y lo que salta.',
    },
  ],
  citas: [{ recurso: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi', lugar: 'p. 7' }],
});
