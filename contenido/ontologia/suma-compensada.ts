import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'suma-compensada',
  nombre: 'suma compensada',
  ingles: 'compensated summation',
  variantes: ['suma de Kahan', 'Kahan summation', 'compensated summation'],
  necesidad:
    'Al sumar un número pequeño a uno grande se pierden sus últimas cifras. Si se hace un millón de veces, lo perdido es mucho.',
  definicion:
    'Manera de sumar una lista que guarda en una variable aparte lo que se ha perdido en cada suma y se lo devuelve al sumando siguiente. La cota de su error es el doble de u por la suma de los valores absolutos, más un resto que se nota poco mientras n · u sea pequeño.',
  frontera:
    'Cuesta cuatro operaciones por número en lugar de una. Si llega un número mayor que la suma, pierde lo que llevaba, y hay que restar siempre del mayor de los dos. No arregla un mal [[condicionamiento]], porque la cota lleva los valores absolutos. Y un compilador con permiso para usar las reglas del álgebra la convierte en una suma corriente.',
  falsosAmigos: [
    {
      palabra: 'compensar',
      idioma: 'es',
      aclaracion:
        'Que los errores «se compensen» es la esperanza de que unos vayan hacia arriba y otros hacia abajo. Aquí se calcula cada error y se corrige.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe a mano y hay que compilarla sin `-ffast-math`.',
      codigo: 'float y = x[i] - c;\nfloat t = s + y;\nc = (t - s) - y;\ns = t;',
    },
    cpp: {
      como: 'Se escribe a mano, igual que en C. `std::reduce` no la hace, y además puede cambiar el orden.',
    },
    java: {
      como: '`DoubleStream.sum()` puede usarla. Su documentación deja libre el método y recomienda ordenar por valor absoluto para ganar precisión.',
    },
    python: {
      como: 'Desde Python 3.12, `sum` la usa con los `float`. `math.fsum` da la suma exacta redondeada una vez.',
      codigo: 'sum([0.1] * 10)         # 1.0\nmath.fsum([0.1] * 10)   # 1.0',
    },
    rust: { como: '`iter().sum()` suma en fila. La compensada se escribe a mano.' },
    cuda: {
      como: 'Se escribe a mano. Con `--fmad=true`, que es lo normal, sigue funcionando, porque no tiene productos.',
    },
  },
  vecinos: [
    {
      termino: 'cota-de-error',
      vinculo: 'presupone',
      explicacion:
        'Lo que la distingue de otras maneras de sumar es que su cota apenas crece con la longitud mientras n · u sea pequeño.',
    },
    {
      termino: 'redondeo',
      vinculo: 'presupone',
      explicacion:
        'Funciona porque la resta que recupera lo perdido no redondea mientras la suma sea mayor que lo que se le añade.',
    },
  ],
  citas: [{ recurso: 'goldberg-1991-floating-point', lugar: 'teorema 8, p. 221' }],
});
