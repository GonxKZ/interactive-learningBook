import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-hash',
  nombre: 'función hash',
  ingles: 'hash function',
  variantes: ['funciones hash', 'función de dispersión', 'hash function'],
  necesidad:
    'Un array indexado por la propia clave encontraría cualquier dato con una lectura, pero necesitaría una casilla por cada clave posible, y casi siempre son demasiadas.',
  definicion:
    '[[funcion|Función]] que recibe una clave de un conjunto muy grande y da un número pequeño, casi siempre el de una casilla. Para la misma clave da siempre lo mismo.',
  frontera:
    'No sirve para volver a la clave, porque muchas claves dan el mismo número. Ninguna función fija reparte bien todos los conjuntos de claves. Para cada una hay conjuntos que caen enteros en una casilla.',
  falsosAmigos: [
    {
      palabra: 'función hash criptográfica',
      idioma: 'es',
      aclaracion:
        'Está pensada para que nadie pueda fabricar dos entradas con el mismo resultado, y es mucho más lenta. Para elegir casilla no suele hacer falta tanto.',
    },
    {
      palabra: 'cifrado',
      idioma: 'es',
      aclaracion: 'Lo cifrado se puede recuperar con la llave. De un hash no se recupera nada.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'La biblioteca no trae ninguna. Se escribe, o se toma de otra biblioteca.',
    },
    cpp: {
      como: '`std::hash<T>`. La norma no dice qué cuenta tiene que hacer, y en libstdc++ el hash de un entero es el propio entero.',
      codigo: 'std::hash<long>{}(12345)   // 12345 en libstdc++',
    },
    java: {
      como: 'El método `hashCode`, que tienen todos los objetos. Si dos objetos son iguales según `equals`, sus `hashCode` tienen que ser iguales.',
    },
    python: {
      como: '`hash(x)`. El de un entero pequeño es él mismo. El de una cadena cambia de una ejecución a otra.',
    },
    rust: {
      como: 'El rasgo `Hash` dice qué partes de un valor cuentan, y un `Hasher` hace la cuenta. El de `HashMap` lleva una semilla distinta en cada ejecución.',
    },
    cuda: {
      noExiste: 'No hay ninguna en la biblioteca. Se escribe como cualquier otra función.',
    },
  },
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'es-un',
      explicacion: 'Es una función corriente. Lo especial es para qué se usa lo que devuelve.',
    },
    {
      termino: 'colision',
      vinculo: 'se-distingue-de',
      explicacion:
        'Como hay más claves que números, tiene que haber claves distintas con el mismo resultado.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec04', lugar: 'p. 2' },
    { recurso: 'dpv-2006-ch01', lugar: '§1.5, pp. 43 a 45' },
  ],
});
