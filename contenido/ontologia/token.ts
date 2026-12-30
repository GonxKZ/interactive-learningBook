import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'token',
  nombre: 'ficha',
  ingles: 'token',
  variantes: ['fichas', 'token', 'tokens'],
  necesidad:
    'Las reglas de un lenguaje hablan de nombres, números y signos. Si hablaran de caracteres, cada una tendría que decir también dónde puede haber espacios y comentarios.',
  definicion:
    'Un trozo del texto de un programa que el [[compilador]] trata como una sola cosa, por ejemplo un nombre, un número o un símbolo. Lleva apuntados su clase, el texto y el sitio en el que estaba.',
  frontera:
    'Los espacios y los comentarios suelen separar fichas sin serlo. En Python, los saltos de línea y los cambios de sangrado sí son fichas.',
  falsosAmigos: [
    {
      palabra: 'token',
      idioma: 'en',
      aclaracion:
        'En seguridad, un *token* es un dato que demuestra quién eres. En los modelos de lenguaje es un trozo de texto cortado por frecuencia, sin mirar ninguna gramática.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analizador-lexico',
      vinculo: 'presupone',
      explicacion: 'Las fichas las saca el analizador léxico, y las demás etapas ya no ven los caracteres.',
    },
    {
      termino: 'gramatica',
      vinculo: 'parte-de',
      explicacion:
        'Las fichas son los terminales de la gramática de un lenguaje, lo que no se puede cambiar por nada más.',
    },
  ],
  citas: [
    { recurso: '06-2023-jls-se21-chapter-2-grammars', lugar: '§2.2' },
    { recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis', lugar: 'pág. L7.1' },
  ],
});
