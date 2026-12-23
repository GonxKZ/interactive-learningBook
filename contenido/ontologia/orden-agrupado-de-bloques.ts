import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-agrupado-de-bloques',
  nombre: 'orden agrupado de bloques',
  ingles: 'grouped ordering',
  variantes: ['orden agrupado', 'grouped ordering'],
  necesidad:
    'Si los bloques de una multiplicación van fila a fila, los que corren a la vez comparten las filas de A y necesitan casi toda la matriz B, que no cabe en la L2.',
  definicion:
    'Juntar las filas de teselas en grupos y recorrer cada grupo bajando por sus columnas, para que los bloques que coinciden en la GPU formen un rectángulo y compartan más datos.',
  frontera: 'Los resultados son los mismos. Solo sirve si el kernel estaba esperando a la memoria global.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tesela-de-bloque',
      vinculo: 'presupone',
      explicacion: 'Es lo que se ordena. Cada bloque calcula una.',
    },
  ],
  citas: [
    { recurso: '17-2026-openai-triton-matmul-tutorial', lugar: '«L2 Cache Optimizations»' },
    { recurso: '17-2024-spector-thunderkittens-stanford', lugar: '§3.3, pág. 8' },
  ],
});
