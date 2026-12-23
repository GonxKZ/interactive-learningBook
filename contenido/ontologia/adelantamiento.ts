import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'adelantamiento',
  nombre: 'adelantamiento',
  ingles: 'forwarding',
  variantes: ['forwarding', 'bypassing', 'bypass'],
  necesidad:
    'Un resultado existe desde que la ALU acaba, pero no llega al banco de registros hasta dos ciclos después. Quien lo necesita enseguida tenía que esperar un rodeo.',
  definicion:
    'Técnica que lleva un resultado desde el registro del cauce en el que está hasta la entrada de la unidad que lo necesita, sin esperar a que se escriba en el banco de registros.',
  frontera:
    'No sirve si el dato aún no existe. El de una carga aparece un ciclo más tarde que el de una suma, y la instrucción siguiente tiene que esperar aunque estén todos los atajos.',
  falsosAmigos: [
    {
      palabra: 'store-to-load forwarding',
      idioma: 'en',
      aclaracion:
        'Se parece y es de otra parte del procesador. Una lectura recibe el dato de una escritura anterior en la misma dirección sin pasar por la caché.',
    },
    {
      palabra: 'adelantar',
      idioma: 'es',
      aclaracion: 'La instrucción no se adelanta a ninguna otra. Lo que llega antes es el dato.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'riesgo-de-datos',
      vinculo: 'presupone',
      explicacion: 'Existe para quitar esperas de este tipo.',
    },
    { termino: 'burbuja', vinculo: 'alternativa-a', explicacion: 'Donde llega el atajo, la burbuja sobra.' },
  ],
  citas: [{ recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 40' }],
});
