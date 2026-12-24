import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'corte-minimo',
  nombre: 'corte mínimo',
  ingles: 'minimum cut',
  variantes: ['cortes mínimos', 'minimum cut', 'min cut'],
  necesidad: 'Se tiene un flujo y se sospecha que no cabe más. Probar caminos no basta para estar seguro.',
  definicion:
    'De todas las maneras de partir una red en dos, con el origen a un lado y el destino al otro, la que deja menos capacidad de un lado al otro.',
  frontera:
    'Solo cuentan las aristas que van del lado del origen al del destino. Su capacidad es la misma que el flujo máximo.',
  falsosAmigos: [
    {
      palabra: 'corte consistente',
      idioma: 'es',
      aclaracion: 'En un sistema distribuido, una foto de varios procesos que podría haber ocurrido.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'flujo-maximo',
      vinculo: 'presupone',
      explicacion: 'Demuestra que el que se tiene no se puede mejorar.',
    },
    {
      termino: 'red-residual',
      vinculo: 'se-implementa-con',
      explicacion: 'A un lado quedan los vértices a los que todavía se llega por ella.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch07',
      lugar: 'pp. 214 y 215',
    },
    {
      recurso: 'mit-6046j-2015-lec13',
      lugar: 'transparencias 10 a 13',
    },
  ],
});
