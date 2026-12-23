import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recoleccion-por-copia',
  nombre: 'recolección por copia',
  ingles: 'copying garbage collection',
  variantes: [
    'recolector que copia',
    'recolectores que copian',
    'semiespacios',
    'copying collector',
    'semispace collector',
    'scavenging',
  ],
  necesidad:
    'Barrer obliga a pasar por todos los objetos, también por los que ya no sirven, que suelen ser casi todos.',
  definicion:
    'Llevarse a una zona vacía los objetos que se alcanzan, uno detrás de otro, y dar por libre la zona entera de la que han salido.',
  frontera:
    'La basura ni se mira. Hace falta un sitio vacío al que copiar, y en la versión más sencilla es la mitad del montón.',
  falsosAmigos: [
    {
      palabra: 'copia de seguridad',
      idioma: 'es',
      aclaracion: 'No quedan dos ejemplares de nada. En cuanto se acaba, los de antes se dan por perdidos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero-de-reenvio',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que evita copiar dos veces el mismo objeto.',
    },
    {
      termino: 'reserva-por-incremento',
      vinculo: 'se-distingue-de',
      explicacion: 'Al acabar, todo lo libre está junto, y se puede pedir memoria así.',
    },
    {
      termino: 'recoleccion-de-basura',
      vinculo: 'es-un',
      explicacion: 'Encuentra los objetos en uso y no toca los demás.',
    },
  ],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.4, pp. 10 y 11' },
  ],
});
