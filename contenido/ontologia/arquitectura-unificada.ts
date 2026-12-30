import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-unificada',
  nombre: 'arquitectura unificada',
  ingles: 'unified shader architecture',
  variantes: ['procesadores unificados'],
  necesidad:
    'Una tarjeta gráfica tenía unos procesadores para las esquinas de los triángulos y otros para los puntos. Según la escena, sobraban de unos y faltaban de los otros.',
  definicion:
    'Una GPU en la que todos los procesadores son iguales y hacen lo que toque en cada momento, esquinas, puntos o cualquier otra cuenta. La primera de NVIDIA fue la G80, en 2006.',
  frontera:
    'Unificados están los procesadores que se programan. Los circuitos que solo hacen una cosa, como rellenar un triángulo o cruzar un rayo con una caja, siguen aparte.',
  falsosAmigos: [
    {
      palabra: 'memoria unificada',
      idioma: 'es',
      aclaracion:
        'Ahí lo que se junta son las memorias, para que la CPU y la GPU usen los mismos punteros. No tiene que ver con los procesadores.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sm',
      vinculo: 'se-implementa-con',
      explicacion: 'Los procesadores iguales de NVIDIA son sus SM.',
    },
    {
      termino: 'gpgpu',
      vinculo: 'se-distingue-de',
      explicacion: 'Con ella dejó de hacer falta disfrazar los cálculos de dibujo.',
    },
  ],
  citas: [{ recurso: '17-2009-nvidia-fermi-gf100-whitepaper', lugar: 'pág. 4' }],
});
