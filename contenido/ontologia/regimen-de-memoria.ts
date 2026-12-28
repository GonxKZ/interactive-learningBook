import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regimen-de-memoria',
  nombre: 'régimen de memoria',
  ingles: 'memory management scheme',
  variantes: ['regímenes de memoria', 'memory management'],
  necesidad:
    'Dos versiones del mismo programa piden los mismos objetos en el mismo orden, y una gasta varias veces más procesador que la otra y ocupa la tercera parte.',
  definicion:
    'Quién decide que un objeto ya no hace falta, y en qué momento. Puede ser quien escribe el programa, su dueño al desaparecer, un contador que llega a cero o un recolector que recorre lo que sigue vivo.',
  frontera:
    'No va con el lenguaje. Un programa en C puede contar referencias, y uno en Rust, usar una arena. El lenguaje pone uno por omisión y hace más o menos cómodos los demás.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'A mano, con `free`, o con lo que uno se haga.' },
    cpp: { como: 'Por el dueño, con destructores, y por contador con `shared_ptr`.' },
    java: { como: 'Con un recolector, a elegir entre varios.' },
    python: { como: 'Por contador, y con un recolector para los ciclos.' },
    rust: { como: 'Por el dueño, y por contador con `Rc` y `Arc`.' },
    cuda: { como: 'A mano, y casi siempre todo de una vez, antes y después del núcleo.' },
  },
  vecinos: [
    {
      termino: 'politica-de-recuperacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El régimen dice quién decide y cuándo. La política, de qué manera vuelve la memoria a estar libre.',
    },
  ],
  citas: [{ recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§1 y §2' }],
});
