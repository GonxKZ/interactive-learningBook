import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-axiomatica',
  nombre: 'semántica axiomática',
  ingles: 'axiomatic semantics',
  variantes: ['semánticas axiomáticas', 'lógica de Hoare', 'Hoare logic'],
  necesidad:
    'Ejecutar un programa dice qué hace con unos datos. Para saber que hace lo que debe con todos, hay que poder razonar sobre su texto.',
  definicion:
    'Decir lo que significa cada construcción de un lenguaje con reglas que permiten demostrar qué es verdad después de ejecutarla, sabiendo lo que era verdad antes.',
  frontera:
    'Solo asegura lo que se haya puesto en las afirmaciones. Un resultado puede cumplirlas todas y no ser lo que se quería, porque a nadie se le ocurrió pedirlo.',
  falsosAmigos: [
    {
      palabra: 'axioma',
      idioma: 'es',
      aclaracion:
        'Aquí un axioma es una regla sin premisas. Que sea verdad se demuestra con la semántica operacional.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'triple-de-hoare',
      vinculo: 'se-implementa-con',
      explicacion: 'Todas sus reglas hablan de triples.',
    },
    {
      termino: 'semantica-operacional',
      vinculo: 'alternativa-a',
      explicacion: 'Dice qué pasos se dan. Con ella se comprueba que estas reglas no mienten.',
    },
  ],
  citas: [
    { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§1 y §3' },
    { recurso: '06-1992-nielson-nielson-semantics-with-applications', lugar: '§1.1, pág. 2' },
  ],
});
