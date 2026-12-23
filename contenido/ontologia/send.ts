import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'send',
  nombre: 'Send',
  ingles: 'Send',
  variantes: ['Send'],
  necesidad:
    'Un `Rc` lleva un contador que se suma sin cuidado. Si dos hilos tienen copias, los dos lo tocan a la vez, y al final se libera algo que se está usando, o no se libera nunca.',
  definicion:
    'Rasgo de Rust que tienen los tipos cuyos valores se pueden mandar a otro hilo. Lo piden `thread::spawn` y los canales, y el compilador lo pone solo cuando todas las piezas del tipo lo tienen.',
  frontera:
    'Mandar no es compartir. Un `Cell` se puede mandar a otro hilo, porque quien lo manda se queda sin él. Lo que no se puede es que lo miren dos a la vez, y de eso se ocupa [[sync|Sync]].',
  falsosAmigos: [
    {
      palabra: 'send',
      idioma: 'en',
      aclaracion:
        'En programación de redes, `send` es la función que manda bytes. Aquí no se ejecuta nada, es una propiedad del tipo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
    cpp: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
    java: {
      noExiste:
        'Cualquier objeto se puede pasar a otro hilo, y la clase dice en su documentación si lo aguanta.',
    },
    python: { noExiste: 'Cualquier objeto se puede pasar a otro hilo.' },
    rust: {
      como: 'Se escribe como límite. No tiene métodos.',
      codigo: "fn lanzar<T: Send + 'static>(cosa: T) { /* … */ }",
    },
    cuda: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
  },
  vecinos: [
    {
      termino: 'rasgo-automatico',
      vinculo: 'es-un',
      explicacion: 'El compilador lo decide mirando los campos.',
    },
    {
      termino: 'sync',
      vinculo: 'se-distingue-de',
      explicacion: '`Send` habla de dar un valor. `Sync`, de dejar que lo miren.',
    },
  ],
  citas: [
    { recurso: '10-2026-rust-std-send', lugar: 'Descripción de `Send`' },
    { recurso: '10-2014-rfc-0458-send-improvements', lugar: '«Summary»' },
  ],
});
