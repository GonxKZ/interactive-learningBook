import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-en-capas',
  nombre: 'arquitectura en capas',
  ingles: 'layered architecture',
  variantes: ['arquitecturas en capas', 'sistema en capas', 'layered system'],
  necesidad:
    'Un programa que pide un archivo no quiere saber de qué marca es el disco, y quien hace el disco no quiere saber qué programas hay.',
  definicion:
    'Estilo en el que las piezas están ordenadas, y cada una usa solo a la de debajo para dar servicio a la de encima.',
  frontera:
    'Un cambio toca como mucho a dos capas más, y solo mientras nadie se salte ninguna. A veces la velocidad obliga a saltárselas.',
  falsosAmigos: [
    {
      palabra: 'nivel',
      idioma: 'es',
      aclaracion:
        'En inglés, *tier* suele ser una máquina o un proceso, y *layer*, una parte del código. Tres capas pueden estar en un solo proceso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estilo-arquitectonico',
      vinculo: 'es-un',
      explicacion: 'La regla es que solo se habla con la vecina.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1994_garlan_shaw_introduction_to_software_architecture',
      lugar: 'p. 11 y 12 (PDF 14 y 15)',
    },
  ],
});
