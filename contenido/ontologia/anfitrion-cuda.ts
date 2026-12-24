import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'anfitrion-cuda',
  nombre: 'anfitrión',
  ingles: 'host',
  variantes: ['host'],
  necesidad:
    'Un programa de CUDA se ejecuta en dos procesadores con dos memorias, y hay que poder decir de cuál se habla.',
  definicion:
    'La CPU y la memoria que tiene al lado. Ahí empieza el programa, y desde ahí se reserva, se copia y se lanza.',
  frontera: 'Es un papel. En una máquina con varias GPU hay un anfitrión y varios dispositivos.',
  falsosAmigos: [
    {
      palabra: 'anfitrión',
      idioma: 'es',
      aclaracion:
        'En redes y en contenedores, el *host* es la máquina entera. Aquí es solo su CPU con su memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dispositivo-cuda',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la otra mitad, la GPU con su memoria.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.1' }],
});
