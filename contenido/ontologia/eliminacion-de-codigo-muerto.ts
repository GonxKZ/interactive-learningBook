import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'eliminacion-de-codigo-muerto',
  nombre: 'eliminación de código muerto',
  ingles: 'dead code elimination',
  variantes: ['código muerto', 'dead code elimination', 'dead code', 'DCE'],
  necesidad:
    'Los demás pases dejan detrás cuentas que ya no usa nadie y bloques a los que no se llega. Si no los quita nadie, se siguen ejecutando.',
  definicion:
    'Quitar las instrucciones cuyo resultado no hace falta para nada que se note desde fuera, y los bloques por los que no se puede pasar.',
  frontera:
    'Que nadie use el resultado no basta. Una instrucción que escribe, que gasta o que puede parar el programa se nota aunque su resultado se tire.',
  falsosAmigos: [
    {
      palabra: 'código muerto',
      idioma: 'es',
      aclaracion:
        'En una revisión de código suele ser una función a la que ya no llama nadie. Para el compilador es cualquier línea de más, y casi todas las ha escrito él.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'regla-como-si',
      vinculo: 'presupone',
      explicacion: 'Es la que dice qué se nota desde fuera.',
    },
  ],
  citas: [
    {
      recurso: '06-1991-wegman-zadeck-constant-propagation-conditional-branches-sccp',
      lugar: '§3.4, pág. 191, nota 4',
    },
    { recurso: '06-2026-llvm-analysis-and-transform-passes', lugar: '«adce» y «dce»' },
  ],
});
