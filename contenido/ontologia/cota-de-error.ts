import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cota-de-error',
  nombre: 'cota de error',
  ingles: 'error bound',
  variantes: ['cotas de error', 'cota del error', 'error bound'],
  necesidad:
    'Dos versiones de un programa dan resultados algo distintos. Hay que decidir si la diferencia se explica por el redondeo o si una de las dos está mal.',
  definicion:
    'Cantidad que se puede calcular sin conocer el resultado exacto y de la que se ha demostrado que el error no pasa. Para sumar n números en fila es γ · Σ|x|, con γ = (n − 1)u / (1 − (n − 1)u) y u la mitad del [[epsilon-de-maquina|épsilon de máquina]].',
  frontera:
    'Se pone en el peor caso, así que suele ser mucho mayor que el error de verdad. Si n · u se acerca a 1, crece tanto que no sirve para nada. Y solo cuenta el redondeo de las sumas: si los sumandos ya traían error, hay que añadirlo.',
  falsosAmigos: [
    {
      palabra: 'estimación',
      idioma: 'es',
      aclaracion:
        'Una estimación dice cuánto se espera que valga el error y puede quedarse corta. Una cota no puede.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'error-relativo',
      vinculo: 'presupone',
      explicacion: 'Sale de poner un tope al error relativo de cada operación y ver cómo se juntan.',
    },
    {
      termino: 'suma-compensada',
      vinculo: 'se-distingue-de',
      explicacion:
        'La suma compensada es un método para sumar. Su cota apenas crece con la cantidad de sumandos mientras n · u sea pequeño.',
    },
    {
      termino: 'condicionamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'El condicionamiento depende de los datos. La cota, dividida por el resultado, es el producto de los dos.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 183 y p. 238' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 3' },
  ],
});
