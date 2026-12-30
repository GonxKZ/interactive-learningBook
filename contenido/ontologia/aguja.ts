import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aguja',
  nombre: 'aguja',
  ingles: 'needle',
  variantes: ['agujas', 'needles', 'needle'],
  necesidad: 'Con un archivo por foto, para leer cada una hay que leer antes dónde está.',
  definicion:
    'En Haystack, una foto con unos pocos datos delante y detrás, metida en un archivo enorme en el que las fotos van una a continuación de otra.',
  frontera:
    'No se cambia nunca, salvo la bandera que dice que está borrada. Girar una foto es escribir otra aguja al final.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'inodo',
      vinculo: 'alternativa-a',
      explicacion:
        'Un sistema de archivos guarda en el disco dónde está cada archivo. De una aguja, eso se lleva en la memoria.',
    },
  ],
  citas: [
    { recurso: '16_pap_2010_beaver_haystack_facebook_photo_storage_osdi', lugar: '§3.4 y tabla 1, pp. 5-6' },
  ],
});
