import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo-giratorio',
  nombre: 'cerrojo giratorio',
  ingles: 'spin lock',
  variantes: ['cerrojos giratorios', 'spin lock', 'spinlock', 'spin locks', 'spinlocks'],
  necesidad:
    'Dormir a un hilo y despertarlo son dos llamadas al sistema y dos cambios de hilo. Si el cerrojo se va a soltar dentro de cincuenta instrucciones, sale más caro que esperar.',
  definicion:
    '[[cerrojo|Cerrojo]] en el que quien no puede entrar sigue en marcha, preguntando en un bucle, hasta que lo consigue.',
  frontera:
    'Necesita que quien lo tiene cogido esté en marcha en otro procesador. Si el sistema lo ha parado, los que giran gastan sus turnos sin que pueda pasar nada.',
  falsosAmigos: [
    {
      palabra: 'busy waiting',
      idioma: 'en',
      aclaracion:
        'Es la espera activa, cualquier bucle que pregunta hasta que algo cambia. Un cerrojo giratorio es uno de sus usos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo',
      vinculo: 'es-un',
      explicacion: 'Es un cerrojo que espera sin ceder el procesador.',
    },
    {
      termino: 'lectura-modificacion-escritura',
      vinculo: 'se-implementa-con',
      explicacion: 'Basta con un intercambio para cogerlo.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Cada intento que escribe se lleva la línea de los demás.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.7, p. 8 y 9' },
    { recurso: 'mit-6172-2018-lec16', lugar: 'diapositivas 16 y 17' },
  ],
});
