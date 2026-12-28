import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'geometria-virtualizada',
  nombre: 'geometría virtualizada',
  ingles: 'virtualized geometry',
  variantes: ['virtualized geometry', 'geometría virtual'],
  necesidad:
    'Las mallas de una escena no caben en la memoria de la tarjeta, y desde donde está la cámara casi todo ese detalle no se distingue.',
  definicion:
    'Manera de guardar las mallas en páginas con varios niveles de detalle, de modo que en la memoria estén solo las que hacen falta para lo que se ve, dentro de un tamaño fijo.',
  frontera:
    'El límite que desaparece es el de lo que mide cada modelo. Queda el de la memoria que se le reserva, y si lo que se ve pide más, se ve con menos detalle.',
  falsosAmigos: [
    {
      palabra: 'virtual',
      idioma: 'es',
      aclaracion:
        'Quiere decir lo mismo que en memoria virtual, que se puede nombrar algo que ahora no está cargado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'textura-virtual',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con una textura se sabe qué página hace falta por la coordenada. Con una malla hay que recorrer los niveles.',
    },
    {
      termino: 'grupo-de-triangulos',
      vinculo: 'presupone',
      explicacion: 'Las páginas se llenan de grupos, y los que se simplificaron juntos entran a la vez.',
    },
  ],
  citas: [{ recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 2, 4 y 122–127' }],
});
