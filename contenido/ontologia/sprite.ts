import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sprite',
  nombre: 'sprite',
  ingles: 'sprite',
  variantes: ['imagen con máscara', 'masked image'],
  necesidad:
    'Una nave no es rectangular, y copiar el rectángulo que la contiene borra el fondo que se ve por las esquinas.',
  definicion:
    'Imagen pequeña que se coloca encima de un fondo en cualquier sitio y de la que solo se pintan los píxeles que son suyos. Cuáles lo son lo dice una máscara o un color reservado que significa «aquí no hay nada».',
  frontera:
    'En un C64 los pone el circuito de vídeo sin tocar la imagen de debajo. En un PC son píxeles que el programa escribe en la imagen, y para moverlos hay que reponer lo que tapaban.',
  falsosAmigos: [
    {
      palabra: 'sprite',
      idioma: 'en',
      aclaracion:
        'En inglés, un *sprite* es un duendecillo. El nombre se usó primero para las figuras que ponía el circuito de vídeo, y se ha quedado también para las que dibuja un programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'blit',
      vinculo: 'se-implementa-con',
      explicacion:
        'Para ponerlo en la imagen se copia su rectángulo saltándose los píxeles que la máscara deja fuera.',
    },
    {
      termino: 'mascara-de-bits',
      vinculo: 'se-distingue-de',
      explicacion:
        'La máscara de un sprite dice qué píxeles se pintan. A veces se guarda con un bit por píxel, y entonces es también una máscara de bits.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 46, «Masked Images»',
    },
    { recurso: 'commodore-1982-c64-programmers-reference-guide', lugar: 'cap. 3, «Sprites»' },
  ],
});
