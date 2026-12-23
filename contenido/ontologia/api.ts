import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'api',
  nombre: 'API',
  ingles: 'application programming interface',
  variantes: ['interfaz de programación', 'application programming interface'],
  necesidad:
    'Quien usa una biblioteca necesita saber qué puede pedirle sin leer cómo está hecha, y quien la mantiene necesita saber qué puede cambiar sin estropear el código de los demás.',
  definicion:
    'Lo que una biblioteca ofrece a quien escribe código con ella, que son los nombres, los tipos y lo que promete hacer cada función. En C está en la cabecera y en su documentación, y el compilador comprueba la parte de los tipos.',
  frontera:
    'Dice qué se puede escribir, y no cómo queda después de compilar. Dos versiones con la misma API pueden no servir para el mismo ejecutable, y de eso se ocupa la [[abi|ABI]].',
  falsosAmigos: [
    {
      palabra: 'API web',
      idioma: 'es',
      aclaracion:
        'Es un servicio al que se le hacen peticiones por la red. La idea es la misma, un acuerdo sobre qué se puede pedir, pero nadie compila contra ella ni comparte memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'abi',
      vinculo: 'se-distingue-de',
      explicacion:
        'La API la lee el compilador en el código fuente. La ABI la siguen los programas ya compilados.',
    },
  ],
  citas: [{ recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§3, p. 34, y ap. D, p. 39' }],
});
