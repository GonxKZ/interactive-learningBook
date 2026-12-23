import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-seguro',
  nombre: 'punto seguro',
  ingles: 'safepoint',
  variantes: ['puntos seguros', 'safepoint', 'safepoints', 'safepoint poll'],
  necesidad:
    'Para mover objetos hay que saber qué registros y qué casillas de la pila guardan referencias, y el compilador solo lo apunta en algunos sitios del programa.',
  definicion:
    'Un lugar del código en el que un hilo puede quedarse parado porque se sabe dónde tiene cada referencia. En esos lugares el propio hilo pregunta si tiene que parar.',
  frontera:
    'El hilo se para él. Nadie lo detiene desde fuera en cualquier instrucción. La parada de todo el programa empieza cuando ha llegado el último, y los que esperan no hacen nada mientras tanto.',
  falsosAmigos: [
    {
      palabra: 'seguro',
      idioma: 'es',
      aclaracion:
        'Lo es para la máquina virtual, que allí puede leer y cambiar lo que tiene el hilo. Al programa no lo protege de nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'parar-el-mundo',
      vinculo: 'se-distingue-de',
      explicacion: 'Parar el mundo es que todos los hilos estén a la vez en un punto seguro.',
    },
    {
      termino: 'recolector-exacto',
      vinculo: 'parte-de',
      explicacion: 'Lo que el compilador apunta en ellos es lo que le permite ser exacto.',
    },
  ],
  citas: [{ recurso: '09-2019-shipilev-quark-22-safepoint-polls', lugar: '«Theory»' }],
});
