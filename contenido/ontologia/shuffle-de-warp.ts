import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'shuffle-de-warp',
  nombre: 'barajado',
  ingles: 'warp shuffle',
  variantes: ['barajado de warp', 'shuffle', 'warp shuffle', '__shfl_sync'],
  necesidad:
    'Un hilo necesita el número que otro carril de su warp tiene en un registro. Dejarlo en la memoria y volver a leerlo obliga a escribir, esperar y leer.',
  definicion:
    'Operación en la que cada carril de un warp recibe el valor que otro tiene en un registro, sin pasar por la memoria.',
  frontera:
    'Solo llega a los 32 carriles del mismo warp. Todos los que están en la máscara tienen que llamar a la función, y cada uno se lleva un solo valor.',
  falsosAmigos: [
    {
      palabra: 'shuffle',
      idioma: 'en',
      aclaracion:
        'En una baraja las cartas cambian de sitio y no se repiten. Aquí varios carriles pueden pedir el mismo valor.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion:
        'Funciona porque los registros de los 32 carriles están en el mismo SM y los atiende la misma instrucción.',
    },
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'alternativa-a',
      explicacion: 'Entre hilos de warps distintos hay que dejar el número en ella y poner una barrera.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.6.5' },
    { recurso: '17-2018-lin-warp-level-primitives', lugar: '§Synchronized Data Exchange' },
  ],
});
