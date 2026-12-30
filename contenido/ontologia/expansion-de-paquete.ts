import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expansion-de-paquete',
  nombre: 'expansión de paquete',
  ingles: 'pack expansion',
  variantes: ['expansiones de paquete', 'expansión de un paquete', 'expandir'],
  necesidad: 'Con un paquete en la mano hay que hacer algo con cada elemento, y no se sabe cuántos hay.',
  definicion:
    'Un patrón seguido de `...`. El compilador escribe el patrón una vez por elemento, con ese elemento en lugar del nombre del paquete, y separa las copias con comas.',
  frontera:
    'Solo vale donde cabe una lista, como los argumentos de una llamada o unas llaves. No es una instrucción que se repita, y suelta no compila.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'El preprocesador copia `__VA_ARGS__` entero, sin tocar cada parte.' },
    cpp: { como: 'El patrón es lo que hay a la izquierda de los puntos.', codigo: 'g(doble(valores)...);' },
    java: { noExiste: 'Se recorre el array.' },
    python: { como: '`f(*args)` reparte una tupla entre los parámetros. No aplica nada a cada elemento.' },
    rust: { como: 'Dentro de una macro, `$(doble($x)),*` repite el patrón.' },
    cuda: { como: 'Como en C++, también dentro de un kernel.' },
  },
  vecinos: [{ termino: 'paquete-de-parametros', vinculo: 'presupone', explicacion: 'Es lo que se expande.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.4, párrs. 5 y 7' }],
});
