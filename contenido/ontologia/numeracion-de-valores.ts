import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'numeracion-de-valores',
  nombre: 'numeración de valores',
  ingles: 'value numbering',
  variantes: ['numerar los valores', 'value numbering', 'GVN', 'LVN'],
  necesidad:
    'La misma cuenta aparece varias veces en una función, muchas de ellas sin que se vea en el código fuente, como la dirección de `v[i]` en `v[i] = v[i] + 1`. Hacerla una vez basta.',
  definicion:
    'Dar el mismo número a dos expresiones cuando se puede demostrar que valen lo mismo, y calcular solo la primera. Dos cuentas llevan el mismo número si hacen la misma operación con operandos que también lo llevan.',
  frontera:
    'Compara valores, y no nombres. Dos líneas escritas igual pueden valer cosas distintas si entre ellas cambia una variable, y dos escritas de otra manera pueden valer lo mismo. La *local* mira un bloque. La *global*, toda la función.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'forma-ssa',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada nombre tiene un solo valor, y comparar nombres es ya comparar valores.',
    },
    {
      termino: 'propagacion-de-constantes',
      vinculo: 'se-distingue-de',
      explicacion:
        'La propagación sabe cuánto vale algo. La numeración solo sabe que dos cosas valen lo mismo.',
    },
  ],
  citas: [
    { recurso: '06-1995-click-global-code-motion-global-value-numbering', lugar: '§1, pág. 246' },
    {
      recurso: '06-2020-cornell-cs6120-lesson-03-local-analysis-optimization',
      lugar: '«Local Value Numbering»',
    },
  ],
});
