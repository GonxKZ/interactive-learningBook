import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-cache-ideal',
  titulo: 'Multiplicar matrices con una caché ideal',
  resumen:
    'Dos matrices de 16 por 16 y una caché en la que caben unas pocas líneas. Se elige el lado de la tesela y el tamaño de la caché, y se cuentan las líneas que se traen de la memoria.',
  representa: [
    'Las 4096 multiplicaciones, en el orden de los seis bucles, y los tres números que toca cada una.',
    'Una caché sin conjuntos en la que cualquier línea puede ir a cualquier hueco.',
    'Que una línea traída sirve para ocho números, y que hay que volver a traerla si ha salido.',
  ],
  omite: [
    'Los conjuntos de las cachés de verdad. Con ellos hay teselas que caben y aun así fallan.',
    'El reemplazo óptimo del modelo. Aquí sale la línea que lleva más tiempo sin usarse, que es lo que puede hacer un programa sin conocer el futuro.',
    'Las líneas cambiadas de c, que además hay que devolver a la memoria.',
    'Lo que se tarda, y las líneas que un procesador trae por adelantado.',
  ],
  fuentes: [
    { recurso: 'mit-6172-2018-lec14', lugar: 'pp. 10, 11 y 24' },
    { recurso: 'mit-6172-2018-lec01', lugar: 'p. 47' },
  ],
};
