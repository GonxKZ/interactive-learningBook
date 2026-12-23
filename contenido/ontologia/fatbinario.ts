import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fatbinario',
  nombre: 'fatbinario',
  ingles: 'fat binary',
  variantes: ['fatbin', 'fat binary', 'fatbinarios'],
  necesidad:
    'Quien reparte un programa no sabe qué GPU habrá en cada ordenador, y compilar en el sitio tarda.',
  definicion:
    'Un paquete con varias traducciones del mismo código, que pueden ser cubins para distintas GPU y PTX. Va dentro del ejecutable, y el controlador escoge la que mejor le va a la tarjeta que tiene.',
  frontera: 'No junta programas distintos. Todo lo que lleva sale del mismo código fuente.',
  falsosAmigos: [
    {
      palabra: 'binario universal',
      idioma: 'es',
      aclaracion:
        'Es lo mismo con las instrucciones de la CPU, y lo usa macOS. Quien escoge ahí es el sistema operativo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cubin',
      vinculo: 'presupone',
      explicacion: 'Es lo que lleva para las GPU que ya se conocen.',
    },
    {
      termino: 'compute-cache',
      vinculo: 'se-distingue-de',
      explicacion: 'El fatbinario viaja con el programa, y la caché se llena en cada ordenador.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nvcc-driver-13-5', lugar: '§5.6.2, pág. 62' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.4, págs. 16 y 17' },
  ],
});
