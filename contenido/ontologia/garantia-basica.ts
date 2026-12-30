import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'garantia-basica',
  nombre: 'garantía básica',
  ingles: 'basic exception guarantee',
  variantes: ['basic guarantee', 'garantía básica ante excepciones'],
  necesidad:
    'Una función falla a la mitad y lanza una excepción. Quien la atiende tiene los datos delante y necesita saber si todavía puede usarlos o si lo único seguro es terminar.',
  definicion:
    'Promesa de que, si la operación falla con una excepción, los objetos que tocaba siguen cumpliendo su [[invariante]] y no se ha perdido ningún [[recurso]]. Se pueden seguir usando y se pueden destruir.',
  frontera:
    'No dice con qué valor se quedan. Un vector puede acabar con la mitad de los elementos nuevos y la mitad de los viejos. Es lo mínimo que debe dar una función, porque un objeto roto no se puede ni destruir con seguridad.',
  falsosAmigos: [
    {
      palabra: 'garantía',
      idioma: 'es',
      aclaracion:
        'El fabricante de un coche responde de su garantía. La de una función es la palabra de quien la escribe, y el lenguaje no la comprueba.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Sin excepciones se habla de lo mismo con otras palabras, cómo quedan los datos cuando la función devuelve un error.',
    },
    cpp: {
      como: 'La dan todas las operaciones de la biblioteca, si lo que se guarda dentro cumple también lo suyo. Asignar un vector a otro solo da esta.',
    },
    java: {
      como: 'No tiene un nombre propio en la documentación, y la pregunta es la misma para cualquier método que pueda lanzar.',
    },
    python: { como: 'La pregunta es la misma, y las respuestas casi nunca están escritas.' },
    rust: {
      como: 'En un bloque `unsafe` hay que asegurar al menos que un `panic` no rompa la memoria. La documentación lo llama seguridad mínima ante excepciones.',
    },
    cuda: {
      noExiste:
        'En la GPU no hay excepciones. En las llamadas desde la CPU, la pregunta se hace con el código de error.',
    },
  },
  vecinos: [
    {
      termino: 'garantia-fuerte',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquí los datos quedan bien, y pueden ser otros. Con la fuerte son los de antes.',
    },
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion: 'Lo que se promete conservar es la invariante.',
    },
  ],
  citas: [
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: '§2, p. 2' },
    { recurso: '10-2026-rustonomicon-print', lugar: 'Exception Safety' },
  ],
});
