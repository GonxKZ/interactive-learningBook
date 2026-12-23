import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-de-constantes',
  nombre: 'memoria de constantes',
  ingles: 'constant memory',
  variantes: ['constant memory', '__constant__', '.const'],
  necesidad:
    'Muchos kernels leen en todos los hilos los mismos coeficientes, que no cambian mientras se ejecutan. Repetirlos en los registros de cada hilo gasta sitio.',
  definicion:
    'Una zona de unos 64 KB que la CPU escribe antes de lanzar el kernel y que los hilos solo pueden leer. Tiene su propia caché dentro del [[sm|SM]], que entrega un valor a los 32 carriles de un [[warp]] de una vez.',
  frontera:
    'Va bien si todo el warp pide la misma dirección. Si piden direcciones distintas, se atienden de una en una. No es donde van las variables `const` de un kernel, que suelen acabar en registros o dentro de las instrucciones.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'Una variable `const` de C++ no va a esta memoria. Hace falta declararla con `__constant__` y fuera de cualquier función.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion: 'La caché se diseñó para que un warp entero lea un valor.',
    },
    { termino: 'espacio-de-estado', vinculo: 'es-un', explicacion: 'En PTX es el espacio `.const`.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.5' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.6' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.1.3' },
  ],
});
