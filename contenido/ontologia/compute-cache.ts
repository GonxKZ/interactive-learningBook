import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compute-cache',
  nombre: 'caché de cómputo',
  ingles: 'compute cache',
  variantes: ['compute cache', 'ComputeCache', 'caché del JIT'],
  necesidad:
    'Traducir PTX al cargar un programa tarda, y volver a hacerlo cada vez que arranca sería tirar el tiempo.',
  definicion:
    'Una carpeta del disco donde el controlador guarda el código que ha traducido de PTX. Si se vuelve a cargar el mismo PTX, lo coge de ahí.',
  frontera:
    'Se vacía sola al cambiar de controlador, para que el nuevo vuelva a traducirlo todo con lo que sepa hacer mejor.',
  falsosAmigos: [
    {
      palabra: 'caché',
      idioma: 'es',
      aclaracion:
        'Las de la GPU guardan datos que se acaban de usar y están dentro de la tarjeta. Esta es una carpeta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fatbinario',
      vinculo: 'se-distingue-de',
      explicacion: 'Lo que hay en el fatbinario lo puso quien compiló.',
    },
    {
      termino: 'arquitectura-real',
      vinculo: 'presupone',
      explicacion: 'Lo que guarda es código para la GPU de ese ordenador.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.4.3 y §5.2.2, págs. 18 y 529' },
  ],
});
