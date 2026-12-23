import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ataque-de-colisiones',
  nombre: 'ataque de colisiones',
  ingles: 'HashDoS',
  variantes: ['HashDoS', 'hash flooding', 'ataques de colisiones'],
  necesidad:
    'Una tabla hash va rápida de media, y quien le manda las claves puede ser justo quien quiere que vaya mal.',
  definicion:
    'Mandar a un programa claves elegidas para que todas caigan en el mismo sitio de su tabla hash. Cada una que entra se compara con todas las anteriores, y con unas pocas decenas de miles el programa se queda atascado.',
  frontera:
    'No rompe nada ni lee nada que no deba. Gasta el tiempo del procesador. Para prepararlo hay que saber qué casilla le toca a cada clave, y por eso deja de funcionar si la función lleva una parte secreta y bien mezclada.',
  falsosAmigos: [
    {
      palabra: 'colisión de una función criptográfica',
      idioma: 'es',
      aclaracion:
        'Allí hay que encontrar dos textos con el mismo resumen completo, de cientos de bits. Aquí basta con que coincidan los pocos bits que eligen la casilla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caso-peor',
      vinculo: 'presupone',
      explicacion: 'Consiste en conseguir que la tabla esté siempre en el suyo.',
    },
    {
      termino: 'aleatorizacion-de-direcciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se defiende con la misma idea, un número al azar en cada arranque que quien ataca no conoce.',
    },
  ],
  citas: [{ recurso: 'mit-6046j-2015-lec08', lugar: 'pp. 2 y 3' }],
});
