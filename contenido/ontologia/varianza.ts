import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'varianza',
  nombre: 'varianza',
  ingles: 'variance',
  variantes: [
    'covarianza',
    'contravarianza',
    'invarianza',
    'covariante',
    'contravariante',
    'invariante de tipos',
  ],
  necesidad:
    'Un `Perro` es un `Animal`. Falta por saber si una lista de perros es una lista de animales, y si una función que acepta animales sirve donde se pide una que acepte perros.',
  definicion:
    'Lo que ocurre con la relación de subtipo al meter los tipos dentro de otro. Es covariante si se conserva, contravariante si se da la vuelta e invariante si desaparece.',
  frontera:
    'Depende de para qué se use el tipo de dentro. Si solo se saca, puede ser covariante. Si solo se mete, contravariante. Si se hacen las dos cosas, tiene que ser invariante.',
  falsosAmigos: [
    {
      palabra: 'variance',
      idioma: 'en',
      aclaracion: 'En estadística es lo que se separan los datos de su media. No tienen nada que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Sin subtipos no hay nada que conservar.' },
    cpp: {
      como: 'Las plantillas son invariantes. `std::function` y los punteros inteligentes añaden conversiones a mano, y una función virtual puede devolver un puntero más concreto.',
    },
    java: {
      como: 'Los arrays son covariantes y los genéricos, invariantes, con comodines para cambiarlo en cada uso.',
      codigo: 'List<? extends Number> xs',
    },
    python: { como: 'Solo en las anotaciones, donde se declara con cada variable de tipo.' },
    rust: {
      como: 'Solo afecta a los tiempos de vida, y la calcula el compilador. `&mut T` es invariante en `T`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [{ termino: 'subtipado', vinculo: 'presupone', explicacion: 'Dice qué le pasa a esa relación.' }],
  citas: [{ recurso: '05-1994-liskov-wing-behavioral-notion-of-subtyping', lugar: 'pág. 1812' }],
});
