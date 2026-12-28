import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reemplazo-en-pila',
  nombre: 'reemplazo en pila',
  ingles: 'on-stack replacement',
  variantes: ['OSR', 'on-stack replacement', 'reemplazo en la pila'],
  necesidad:
    'Un método que se llama una vez y da cien millones de vueltas no volverá a empezar. El código compilado que se tenga listo para la próxima llamada no le sirve.',
  definicion:
    'Cambiar el código que ejecuta un método mientras está a la mitad, poniendo en lugar de su marco otro con las mismas variables colocadas como las espera el código nuevo.',
  frontera:
    'Se compila una versión aparte, que empieza en el salto con el que el bucle vuelve arriba y no en la primera línea. Para las llamadas siguientes hace falta otra, la normal.',
  falsosAmigos: [
    {
      palabra: 'reemplazo escalar',
      idioma: 'es',
      aclaracion:
        'Es otra optimización de HotSpot con un nombre parecido. Cambia un objeto por variables sueltas y no toca el marco.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'marco-de-llamada', vinculo: 'presupone', explicacion: 'Es lo que se cambia por otro.' },
    {
      termino: 'compilacion-escalonada',
      vinculo: 'parte-de',
      explicacion: 'Es la manera de subir de escalón sin esperar a la llamada siguiente.',
    },
  ],
  citas: [
    { recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler', lugar: '§2' },
    { recurso: '09-2008-kotzmann-et-al-hotspot-client-compiler-taco08', lugar: '§1.1, p. 7:3' },
  ],
});
