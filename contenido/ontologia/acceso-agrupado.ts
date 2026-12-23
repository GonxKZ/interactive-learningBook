import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acceso-agrupado',
  nombre: 'acceso agrupado',
  ingles: 'coalesced access',
  variantes: ['accesos agrupados', 'coalescing', 'coalesced memory access'],
  necesidad:
    'Un warp hace 32 peticiones con cada carga. Si cada una fuera un viaje a la memoria, casi todo lo que viaja sobraría.',
  definicion:
    'Una carga o una escritura de un warp en la que varios carriles caen en los mismos sectores, de manera que cada sector viaja una vez y se aprovecha entero o casi entero.',
  frontera:
    'Agrupar lo hace siempre el hardware. Lo que depende del programa es que haya algo que agrupar. El orden de los carriles da igual, y basta con que entre todos llenen los sectores que tocan.',
  falsosAmigos: [
    {
      palabra: 'coalesce',
      idioma: 'en',
      aclaracion:
        'En SQL, `COALESCE` devuelve el primer valor que no es nulo, y en un asignador de memoria es juntar dos huecos libres vecinos. En los tres casos algo se junta, y cada vez es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sector-de-cache',
      vinculo: 'presupone',
      explicacion: 'Se cuenta en sectores. Con 32 `float` seguidos son cuatro, y con uno en cada sitio, 32.',
    },
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion: 'Solo se juntan las peticiones de los 32 carriles de una misma instrucción.',
    },
    {
      termino: 'localidad',
      vinculo: 'se-distingue-de',
      explicacion:
        'La localidad es de un hilo que vuelve a pedir cosas cercanas. Aquí los que piden cosas cercanas son 32 hilos a la vez.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.1' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.1' },
  ],
});
