import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desvirtualizacion',
  nombre: 'desvirtualización',
  ingles: 'devirtualization',
  variantes: ['desvirtualizar', 'desvirtualiza', 'devirtualization'],
  necesidad:
    'Muchas llamadas virtuales solo pueden acabar en un sitio. Si el compilador lo descubre, sobra el rodeo.',
  definicion:
    'Optimización que cambia una llamada virtual por una directa cuando el compilador sabe, o sospecha, qué función se va a ejecutar.',
  frontera:
    'Lo que se gana casi nunca es el salto. Al saber qué función es, el compilador puede meter su código en el sitio de la llamada y seguir optimizando a través de ella.',
  falsosAmigos: [
    {
      palabra: 'virtualización',
      idioma: 'es',
      aclaracion: 'Hacer que un ordenador parezca varios. No es lo contrario.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'despacho-dinamico', vinculo: 'presupone', explicacion: 'Es lo que quita.' },
    { termino: 'despacho-estatico', vinculo: 'presupone', explicacion: 'Es en lo que lo convierte.' },
  ],
  citas: [{ recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.139' }],
});
