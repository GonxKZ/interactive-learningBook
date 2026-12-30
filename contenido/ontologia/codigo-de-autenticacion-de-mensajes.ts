import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-de-autenticacion-de-mensajes',
  nombre: 'código de autenticación de mensajes',
  ingles: 'message authentication code',
  variantes: ['MAC'],
  necesidad:
    'Hay que saber que un mensaje viene de quien dice y que no lo han cambiado, y firmar cada uno tarda demasiado.',
  definicion:
    'Resumen de un mensaje calculado con una clave que solo conocen los dos que se hablan. Quien lo recibe lo vuelve a calcular con su copia de la clave, y si sale lo mismo, el mensaje es bueno.',
  frontera:
    'No le sirve a nadie más. Los dos tienen la misma clave, así que ninguno puede demostrar a un tercero que lo escribió el otro.',
  falsosAmigos: [
    {
      palabra: 'MAC',
      idioma: 'en',
      aclaracion: 'La dirección MAC es el número de una tarjeta de red, y no tiene que ver con esto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mensaje-firmado',
      vinculo: 'alternativa-a',
      explicacion: 'Se calcula unas mil veces más deprisa que una firma, y no se le puede enseñar a otro.',
    },
    {
      termino: 'funcion-hash',
      vinculo: 'se-implementa-con',
      explicacion: 'La clave se mezcla con el mensaje y se calcula el resumen de todo.',
    },
  ],
  citas: [
    { recurso: '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi', lugar: '§5.2, p. 8' },
  ],
});
