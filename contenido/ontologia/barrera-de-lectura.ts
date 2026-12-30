import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-lectura',
  nombre: 'barrera de lectura',
  ingles: 'read barrier',
  variantes: ['barreras de lectura', 'barrera de carga', 'barreras de carga', 'read barrier', 'load barrier'],
  necesidad:
    'El recolector acaba de mudar un objeto. El programa lee un campo que todavía tiene la dirección vieja y escribe en una copia que ya no vale.',
  definicion:
    'Código que se ejecuta cada vez que el programa lee una referencia de la memoria, antes de dejar que la use. Mira si sigue siendo buena, y si no, la corrige.',
  frontera: 'No va en las variables locales, porque lo que hay en ellas ya se corrigió al leerlo.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'Las barreras de memoria ordenan lo que ven los hilos. Esta es un trozo de código, y no ordena nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'puntero-de-reenvio', vinculo: 'presupone', explicacion: 'De ahí saca la dirección nueva.' },
  ],
  citas: [
    { recurso: '09-1978-baker-list-processing-in-real-time', lugar: '§2' },
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§3.4, p. 22' },
  ],
});
