import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'movimiento-condicional',
  nombre: 'movimiento condicional',
  ingles: 'conditional move',
  variantes: ['movimientos condicionales'],
  necesidad: 'Elegir entre dos números con un salto sale caro si el procesador no puede adivinar cuál toca.',
  definicion:
    '[[instruccion|Instrucción]] que copia un operando en un registro solo si se cumple una condición, sin cambiar el camino que sigue el programa.',
  frontera:
    'Los dos valores se calculan aunque se use uno. Si el operando está en la memoria, x86-64 lo lee aunque la condición no se cumpla, así que no sirve para evitar una lectura prohibida.',
  falsosAmigos: [
    { palabra: 'mover', idioma: 'es', aclaracion: 'No mueve nada de sitio. Copia, como `mov`.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'salto-condicional',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno elige un camino y el otro un valor.',
    },
    { termino: 'bandera', vinculo: 'presupone', explicacion: 'Mira las mismas banderas que un salto.' },
  ],
  citas: [
    { recurso: 'intel-2025-sdm-vol2a', lugar: 'CMOVcc, pág. 3-157' },
    { recurso: 'cmu-15213-2015-06-machine-control', lugar: 'diapositiva 16' },
  ],
});
