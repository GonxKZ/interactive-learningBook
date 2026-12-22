import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'escritura-diferida',
  nombre: 'escritura diferida',
  ingles: 'write-back',
  variantes: ['write-back', 'postescritura', 'bit de sucio', 'línea sucia'],
  necesidad:
    'Un programa que suma en una variable la escribe millones de veces. Mandarlas todas a la memoria llenaría el camino con valores que ya no le importan a nadie.',
  definicion:
    'Manera de tratar las escrituras en la que se escribe solo en la caché y se marca la línea como sucia. La memoria de detrás se pone al día cuando la línea sale de la caché.',
  frontera:
    'Mientras la línea está sucia, la memoria tiene un valor viejo. Con un solo núcleo no se nota. Con varios, o con un dispositivo que lea la memoria por su cuenta, hace falta un protocolo que avise. Y si se va la luz, lo que estaba sucio se pierde.',
  falsosAmigos: [
    {
      palabra: 'write-back',
      idioma: 'en',
      aclaracion:
        'En la segmentación del cauce, *write back* es la etapa en la que el resultado se escribe en su registro. No tiene que ver con la caché.',
    },
    {
      palabra: 'sucia',
      idioma: 'es',
      aclaracion: 'Una línea sucia no está estropeada. Es la única que tiene el valor bueno.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'escritura-directa',
      vinculo: 'alternativa-a',
      explicacion: 'La directa manda cada escritura a la memoria de detrás en el momento.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'La escritura diferida crea copias que no coinciden. La coherencia se ocupa de que nadie lea la equivocada.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-12-cache-memories',
      lugar: 'p. 16',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'p. 114',
    },
    {
      recurso: 'amd-2023-sog-zen4-57647',
      lugar: '§2.6.2, p. 17',
    },
  ],
});
