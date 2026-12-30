import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocupacion',
  nombre: 'ocupación',
  ingles: 'occupancy',
  variantes: ['occupancy'],
  necesidad:
    'Un SM tapa las esperas de unos warps con el trabajo de otros. Hace falta una medida de cuántos tiene para elegir.',
  definicion:
    'Los [[warp|warps]] que hay activos en un [[sm|SM]], divididos entre el máximo que admite. En la GPU de este libro, 48.',
  frontera:
    'Dice cuántos warps hay dentro, y no cuántos están calculando. Un SM con ocupación completa puede pasarse casi todo el tiempo esperando a la memoria.',
  falsosAmigos: [
    {
      palabra: 'ocupación',
      idioma: 'es',
      aclaracion:
        'No es la carga de la GPU que enseña `nvidia-smi`. Ese número es la parte del tiempo en la que había algún kernel en marcha, aunque ocupara un solo SM.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'presupone', explicacion: 'Es lo que se cuenta.' },
    {
      termino: 'presion-de-registros',
      vinculo: 'presupone',
      explicacion: 'Los registros que gasta cada hilo limitan cuántos warps caben.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.7' }],
});
