import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo-en-dos-fases',
  nombre: 'cerrojo en dos fases',
  ingles: 'two-phase lock',
  variantes: ['cerrojos en dos fases', 'two-phase lock', 'mutex adaptativo'],
  necesidad:
    'Girar es lo mejor si la espera va a ser corta y dormir, si va a ser larga. Al llegar no se sabe cuál de las dos va a tocar.',
  definicion: '[[cerrojo|Cerrojo]] en el que quien espera gira un rato y, si no ha podido entrar, se duerme.',
  frontera:
    'Cuánto girar se elige de antemano o se ajusta con lo que ha ido pasando. Ningún número es bueno para todos los programas.',
  falsosAmigos: [
    {
      palabra: 'two-phase locking',
      idioma: 'en',
      aclaracion:
        'En las bases de datos es otra cosa, coger todos los cerrojos de una transacción antes de soltar ninguno.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mutex',
      vinculo: 'es-un',
      explicacion: 'Acaba durmiendo, después de haber probado a no hacerlo.',
    },
    {
      termino: 'cerrojo-giratorio',
      vinculo: 'se-implementa-con',
      explicacion: 'La primera fase es un cerrojo giratorio con las vueltas contadas.',
    },
    {
      termino: 'cambio-de-contexto',
      vinculo: 'presupone',
      explicacion: 'Lo que cuesta uno es la medida de cuánto conviene girar.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.16, p. 20' },
    { recurso: 'mit-6172-2018-lec16', lugar: 'diapositiva 19' },
  ],
});
