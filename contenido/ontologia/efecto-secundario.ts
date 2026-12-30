import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'efecto-secundario',
  nombre: 'efecto secundario',
  ingles: 'side effect',
  variantes: ['efectos secundarios', 'efecto lateral'],
  necesidad:
    '`puntos + 1` da un número y no toca nada. `puntos++` también da un número, y además deja `puntos` distinto. Para saber si importa qué va primero hay que mirar si alguna de las dos cosas cambia algo.',
  definicion:
    'Lo que hace una expresión además de dar un valor. Es cambiar un objeto, leer o escribir a través de algo `volatile`, llamar a una función de entrada o salida o llamar a otra que haga algo de esto.',
  frontera:
    'El tiempo que tarda y la memoria caché que toca no cuentan. La norma solo habla de lo que cambia en los objetos y en los archivos.',
  falsosAmigos: [
    {
      palabra: 'secundario',
      idioma: 'es',
      aclaracion: 'No quiere decir que importe poco. En `i++;` es lo único que se busca.',
    },
  ],
  lenguajes: {
    c: { como: 'Como en C++.', codigo: 'puntos++;' },
    cpp: { como: 'El optimizador solo puede quitar o mover los que no se noten.', codigo: 'puntos++;' },
    java: {
      como: 'Los operandos se evalúan siempre de izquierda a derecha, así que se sabe en qué orden ocurren.',
    },
    python: {
      como: 'Asignar es una sentencia, y dentro de una expresión solo se puede con `:=`. Casi todos vienen de las llamadas.',
    },
    rust: {
      como: 'No hay `++`, y una asignación no da ningún valor. Los que quedan dentro de una expresión vienen de las llamadas.',
    },
    cuda: { como: 'Como en C++, dentro de cada hilo.' },
  },
  vecinos: [
    {
      termino: 'calculo-de-valor',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la otra parte de evaluar una expresión, la que da el resultado.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.1, párr. 7' }],
});
