import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-operacional',
  nombre: 'semántica operacional',
  ingles: 'operational semantics',
  variantes: [
    'semánticas operacionales',
    'semántica operacional estructural',
    'semántica natural',
    'semántica de paso grande',
    'semántica de paso pequeño',
    'big-step semantics',
    'small-step semantics',
  ],
  necesidad:
    'Quien escribe un intérprete o un compilador tiene que saber qué se calcula, en qué orden y qué pasa si algo sale mal. Una explicación en prosa deja casos sin decir.',
  definicion:
    'Decir lo que significa un programa por lo que pasa al ejecutarlo, con reglas sobre una máquina imaginaria. Las de paso pequeño dicen cuál es el paso siguiente, y las de paso grande, en qué acaba.',
  frontera:
    'La máquina de las reglas no es ningún procesador. No dice cuánto tarda un programa ni dónde está cada variable en la memoria.',
  falsosAmigos: [
    {
      palabra: 'paso',
      idioma: 'es',
      aclaracion:
        'Un paso es una regla aplicada una vez. No es una instrucción del procesador ni una línea del programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'semantica-denotacional',
      vinculo: 'alternativa-a',
      explicacion: 'Dice qué función es el programa y se salta los pasos.',
    },
    {
      termino: 'semantica-axiomatica',
      vinculo: 'alternativa-a',
      explicacion: 'Dice qué se puede asegurar del resultado.',
    },
  ],
  citas: [
    { recurso: '06-1981-plotkin-structural-operational-semantics', lugar: '§1.1' },
    { recurso: '06-1992-nielson-nielson-semantics-with-applications', lugar: '§1.1 y cap. 2' },
  ],
});
