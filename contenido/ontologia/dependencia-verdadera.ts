import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dependencia-verdadera',
  nombre: 'dependencia verdadera',
  ingles: 'true dependence',
  variantes: ['dependencias verdaderas', 'dependencia de flujo', 'flow dependence', 'RAW'],
  necesidad:
    'Para saber cuánto puede correr un trozo de programa hay que separar las esperas que se pueden quitar con más circuito de las que no. Hacía falta un nombre para estas últimas.',
  definicion:
    'Relación entre dos instrucciones en la que la segunda lee un valor que produce la primera. En el orden del programa, la primera es la última que escribe ese valor antes de que la segunda lo lea.',
  frontera:
    'Dice de quién es el dato y no cuánto hay que esperarlo. Con adelantamiento, la espera dura lo que tarda la primera en calcular; sin él, también lo que tarda en guardarlo y en volver a leerlo. Entre dos accesos a memoria puede haberla sin que se vea en el texto, porque depende de si las dos direcciones coinciden.',
  falsosAmigos: [
    {
      palabra: 'riesgo de datos',
      idioma: 'es',
      aclaracion:
        'La dependencia está en el programa y no cambia de un procesador a otro. El riesgo aparece cuando un cauce concreto junta tanto las dos instrucciones que la segunda llegaría antes que el dato.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'riesgo-de-datos',
      vinculo: 'se-distingue-de',
      explicacion: 'La dependencia es del programa; el riesgo, del cauce que lo ejecuta.',
    },
    {
      termino: 'antidependencia',
      vinculo: 'se-distingue-de',
      explicacion: 'En la antidependencia no pasa ningún dato de una instrucción a la otra.',
    },
  ],
  citas: [{ recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 5' }],
});
