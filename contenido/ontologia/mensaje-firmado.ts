import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mensaje-firmado',
  nombre: 'mensaje firmado',
  ingles: 'signed message',
  variantes: ['mensaje con firma digital'],
  necesidad: 'Alguien cuenta lo que le ha dicho otro, y no hay manera de saber si se lo está inventando.',
  definicion:
    'Mensaje que lleva algo que solo ha podido poner quien lo escribió y que cualquiera puede comprobar. Si se cambia una letra, la firma deja de valer.',
  frontera:
    'La firma dice quién lo escribió, y no que sea verdad. El mismo autor puede firmar dos mensajes que se contradicen, y uno viejo se puede volver a mandar con su firma buena. Por eso se numeran.',
  falsosAmigos: [
    {
      palabra: 'firma',
      idioma: 'es',
      aclaracion:
        'La firma de una función son su nombre y los tipos de sus parámetros. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'codigo-de-autenticacion-de-mensajes',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un código solo lo puede comprobar quien tiene la clave, y no sirve para enseñárselo a otro.',
    },
    {
      termino: 'funcion-hash',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo que se firma suele ser el resumen del mensaje, que es más corto.',
    },
  ],
  citas: [
    { recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem', lugar: '§4, pp. 9-10' },
    { recurso: '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi', lugar: '§2, p. 2' },
  ],
});
