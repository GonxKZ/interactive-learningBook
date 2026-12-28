import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espera-de-confirmacion',
  nombre: 'espera de confirmación',
  ingles: 'commit wait',
  variantes: ['commit wait'],
  necesidad:
    'Si se contesta «confirmado» antes de que la hora de la marca haya pasado de verdad, quien empiece después en otra máquina puede recibir una marca menor.',
  definicion:
    'Regla de Spanner. La transacción lleva como marca la hora más tardía que puede ser, y no se enseña ni se contesta nada hasta que el reloj asegura que esa hora ya ha pasado.',
  frontera:
    'Son por lo menos dos veces el margen de error del reloj. Se nota menos de lo que parece, porque se espera a la vez que se escriben las copias.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'truetime',
      vinculo: 'presupone',
      explicacion: 'Sin saber cuánto se puede equivocar el reloj no se sabe cuánto esperar.',
    },
    {
      termino: 'consistencia-externa',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace que el orden de las marcas sea el de los hechos.',
    },
  ],
  citas: [{ recurso: '16_pap_2012_corbett_dean_spanner_google_osdi', lugar: '§4.1.2, p. 7, y §4.2.1, p. 8' }],
});
