import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-estatico',
  nombre: 'análisis estático',
  ingles: 'static analysis',
  variantes: ['static analysis', 'analizador estático', 'static analyzer'],
  necesidad:
    'Un fallo que solo aparece con ciertas entradas puede pasar meses sin verse. Interesa encontrarlo leyendo el programa, sin esperar a que ocurra.',
  definicion:
    'Deducir algo de lo que hará un programa a partir de su texto, sin ejecutarlo. Lo hacen los comprobadores de tipos, los avisos del compilador y herramientas dedicadas a ello.',
  frontera:
    'Un analizador que termina siempre tiene que equivocarse con algún programa si lo que busca depende de cómo se ejecute. Las herramientas que ejecutan el programa y miran, como los sanitizadores, hacen análisis dinámico, y solo saben de lo que ha ocurrido en esa ejecución.',
  falsosAmigos: [
    {
      palabra: 'estático',
      idioma: 'es',
      aclaracion:
        'No tiene relación con la palabra `static` de C ni con los datos que no cambian. Dice que el programa está quieto mientras se le mira.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teorema-de-rice',
      vinculo: 'presupone',
      explicacion: 'De ahí sale que ningún análisis que siempre acabe pueda acertar en todos los casos.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.9, `-Wmaybe-uninitialized`, pp. 130 y 131',
    },
    { recurso: 'erickson-2018-undecidable', lugar: '§7.11, p. 11' },
  ],
});
