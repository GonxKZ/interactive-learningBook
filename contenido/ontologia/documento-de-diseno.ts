import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'documento-de-diseno',
  nombre: 'documento de diseño',
  ingles: 'design document',
  variantes: ['documentos de diseño', 'design doc'],
  necesidad: 'Cambiar un dibujo cuesta una tarde, y cambiar un servicio que ya está en marcha, meses.',
  definicion:
    'Texto que explica cómo va a ser algo antes de programarlo, para que lo lea gente que no lo ha pensado. El de Google tiene apartados fijos, y obligan a contestar qué pasa cuando fallan los demás, cuando se pierden datos o cuando alguien ataca.',
  frontera: 'Es para decidir. Lo que explica cómo funciona algo que ya existe es otra clase de documento.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '16_lib_2020_google_bsrs_04_design_tradeoffs', lugar: '«Google’s Design Document Template»' },
  ],
});
