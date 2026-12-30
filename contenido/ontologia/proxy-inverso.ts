import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proxy-inverso',
  nombre: 'proxy inverso',
  ingles: 'reverse proxy',
  variantes: ['proxies inversos'],
  necesidad:
    'Detrás de una sola dirección hay muchos servidores, y cada uno tendría que ocuparse de cifrar, de comprimir y de defenderse.',
  definicion:
    'Servidor que recibe las peticiones de fuera, se las pasa a los de dentro y devuelve lo que contestan. De paso puede cifrar, comprimir o contestar él con lo que ya tiene guardado.',
  frontera:
    'El de una oficina, que sale a la calle en nombre de los empleados, mira hacia el otro lado y se llama proxy a secas. Y si hay uno solo y se cae, se cae todo lo que tiene detrás.',
  falsosAmigos: [
    {
      palabra: 'proxy',
      idioma: 'es',
      aclaracion: 'También es un patrón de diseño, un objeto que se pone en el sitio de otro.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_gui_2026_donnemartin_system_design_primer', lugar: '«Reverse proxy (web server)»' }],
});
