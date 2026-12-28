import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'verificacion-deductiva',
  nombre: 'verificación deductiva',
  ingles: 'deductive verification',
  variantes: ['deductive verification', 'verificador deductivo'],
  necesidad:
    'Un programa tiene diez mil funciones y bucles que pueden dar cualquier número de vueltas. No hay manera de mirar todas las ejecuciones, ni juntas ni una por una.',
  definicion:
    'Demostrar un programa función a función. A cada una se le escribe su [[especificacion|especificación]], y a cada bucle su [[invariante]]. Con reglas que siguen el código línea a línea se comprueba que, si se cumple lo que la función exige, acaba cumpliéndose lo que promete. Al llegar a una llamada se usa lo que promete la otra función, sin mirar cómo lo hace.',
  frontera:
    'Lo que se demuestra es lo escrito en la especificación. Si se queda corta, la demostración también, y nadie avisa.',
  falsosAmigos: [
    {
      palabra: 'verificación',
      idioma: 'es',
      aclaracion: 'En muchos equipos llaman verificar a pasar las pruebas. Aquí no se ejecuta nada.',
    },
  ],
  lenguajes: {
    c: { como: 'Con herramientas aparte, como RefinedC, que leen el contrato en anotaciones del código.' },
    cpp: { como: 'También con herramientas aparte, que cubren una parte del lenguaje.' },
    java: { como: 'Con herramientas aparte. El contrato se escribe en anotaciones o en comentarios.' },
    python: { como: 'Se puede sobre un subconjunto con tipos.' },
    rust: { como: 'Prusti lee los contratos en atributos encima de cada función, escritos casi en Rust.' },
    cuda: { como: 'Hay que contar además con todos los hilos de un núcleo a la vez.' },
  },
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'presupone',
      explicacion: 'Sin decir qué se le pide a la función no hay nada que demostrar.',
    },
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion: 'Es lo que permite pasar por un bucle una sola vez.',
    },
  ],
  citas: [
    {
      recurso: '10-2022-astrauskas-et-al-prusti-project-formal-verification-rust',
      lugar: '§1 y §2.2',
    },
  ],
});
