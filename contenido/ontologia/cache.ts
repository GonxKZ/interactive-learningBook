import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache',
  nombre: 'caché',
  ingles: 'cache',
  variantes: ['memoria caché', 'cachés', 'cache memory'],
  necesidad:
    'El procesador necesita los datos en unos pocos ciclos y la memoria principal tarda cientos. Copiar cerca lo que más se usa resuelve casi todos los casos sin tocar los programas.',
  definicion:
    'Memoria pequeña y rápida que guarda copias de una parte de otra más grande y más lenta, se llena sola con lo que se va pidiendo y entrega la copia cuando la tiene.',
  frontera:
    'Que el programa no la vea no quiere decir que no le afecte. El tiempo cambia, y ese tiempo se puede medir para averiguar secretos ajenos. Además, en cuanto hay varias cachés con copias de lo mismo hace falta un protocolo que las ponga de acuerdo.',
  falsosAmigos: [
    {
      palabra: 'cash',
      idioma: 'en',
      aclaracion: 'Es dinero en efectivo. En inglés suenan igual y no tienen nada que ver.',
    },
    {
      palabra: 'caché del navegador',
      idioma: 'es',
      aclaracion:
        'La idea es la misma, guardar cerca lo que costó traer. La lleva un programa, en el disco, y tiene que decidir cuándo deja de valer una copia. En la del procesador lo hacen los circuitos.',
    },
    {
      palabra: 'búfer',
      idioma: 'es',
      aclaracion:
        'Un búfer guarda datos de paso, que se leen una vez en el orden en que llegaron. Una caché los guarda por si se vuelven a pedir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion: 'Sin programas que repitan, guardar copias no serviría de nada.',
    },
    {
      termino: 'celda-sram',
      vinculo: 'se-implementa-con',
      explicacion: 'Los bits de las cachés de un procesador están en celdas SRAM, rápidas y caras.',
    },
    {
      termino: 'muro-de-memoria',
      vinculo: 'presupone',
      explicacion: 'Existe porque la memoria principal tarda mucho más que un ciclo.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-11-memory-hierarchy',
      lugar: 'p. 52',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'p. 57',
    },
    {
      recurso: 'drepper-2007-memory',
      lugar: '§3, p. 13',
    },
  ],
});
