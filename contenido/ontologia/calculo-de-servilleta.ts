import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'calculo-de-servilleta',
  nombre: 'cuenta de servilleta',
  ingles: 'back-of-the-envelope calculation',
  variantes: ['cuentas de servilleta', 'cálculo de servilleta', 'cálculos de servilleta'],
  necesidad:
    'Antes de reescribir un bucle, o de escribirlo por primera vez, hace falta saber en qué se va a ir el tiempo, y todavía no hay nada que medir.',
  definicion:
    'Estimación hecha en un minuto con números redondos: cuántos elementos hay, cuántas líneas trae cada uno, cuántas operaciones hace y cuánto cuesta cada cosa.',
  frontera:
    'Acierta qué es lo grande y qué es lo pequeño. La cifra puede salir varias veces mayor que la de verdad, porque el procesador espera varias líneas a la vez y se adelanta a pedir las que van seguidas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-cache',
      vinculo: 'presupone',
      explicacion:
        'En un bucle que recorre muchos datos suele ser lo más caro, y es lo primero que se cuenta.',
    },
  ],
  citas: [{ recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 94 a 99' }],
});
