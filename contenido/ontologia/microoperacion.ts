import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microoperacion',
  nombre: 'microoperación',
  ingles: 'micro-operation',
  variantes: ['micro-op', 'µop', 'micro op', 'macro op'],
  necesidad:
    'Una instrucción de x86-64 puede leer de la memoria y sumar. Dentro lo hacen dos partes distintas del procesador, que necesitan recibir cada una su encargo.',
  definicion:
    'Operación interna en la que un procesador convierte cada instrucción antes de ejecutarla. Su formato es propio de cada [[microarquitectura]] y el programa no puede verlo ni escribirlo.',
  frontera:
    'La cuenta no es una por instrucción. Algunas dan varias, una comparación y el salto que la sigue pueden dar una sola, y copiar un registro en otro puede no ocupar ninguna unidad de cálculo. Además, cada fabricante cuenta a su manera: AMD habla de *macro ops*, que contienen una o dos *micro ops*.',
  falsosAmigos: [
    {
      palabra: 'microinstrucción',
      idioma: 'es',
      aclaracion:
        'Es cada línea de un programa en microcódigo. En los procesadores antiguos no había otra cosa; en los de hoy, casi todas las instrucciones se convierten en microoperaciones sin pasar por el microcódigo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microcodigo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El microcódigo es un programa que genera muchas microoperaciones para una instrucción complicada.',
    },
    {
      termino: 'microarquitectura',
      vinculo: 'parte-de',
      explicacion: 'Cuántas salen de cada instrucción y qué forma tienen lo decide cada diseño.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.3, pág. 14' },
    { recurso: 'agner-fog-2026-microarchitecture', lugar: '§24.3, pág. 248' },
  ],
});
