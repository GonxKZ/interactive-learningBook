import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-por-diario',
  nombre: 'registro por diario',
  ingles: 'journaling',
  variantes: ['diario', 'diarios', 'write-ahead logging', 'registro de escritura anticipada'],
  necesidad:
    'Un cambio en un archivo toca varios bloques del disco, y la corriente se puede ir entre uno y otro. Hace falta que, al volver, el disco esté como antes del cambio o como después, y saberlo sin revisarlo entero.',
  definicion:
    'Técnica que consiste en escribir en una zona aparte del disco lo que se va a cambiar, y después una confirmación, antes de tocar ninguno de los bloques de siempre. Al encender, lo que está confirmado se repite y lo que no lo está se descarta.',
  frontera:
    'No evita que se pierda lo último que has escrito. Lo que estaba en la memoria cuando se fue la luz no llegó ni al diario, y para asegurarlo hay que llamar a `fsync`. En su modo corriente tampoco guarda el contenido de los archivos, solo sus metadatos.',
  falsosAmigos: [
    {
      palabra: 'log',
      idioma: 'en',
      aclaracion:
        'También se llama *log* al archivo donde un programa va contando lo que hace para que lo lea una persona. El diario lo lee el sistema de archivos, y solo después de un corte.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sistema-de-archivos',
      vinculo: 'parte-de',
      explicacion:
        'Es la zona del disco y el código con los que un sistema de archivos sobrevive a un corte.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-42-file-journaling', lugar: '§42.3, pp. 7-16' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§10.4, p. 93' },
  ],
});
