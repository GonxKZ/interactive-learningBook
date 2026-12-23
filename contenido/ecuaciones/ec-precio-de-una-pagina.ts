import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-precio-de-una-pagina',
  titulo: 'Lo que paga un invitado por cada página',
  tex: '\\rho = \\frac{S}{P \\left( f + \\frac{1 - f}{1 - \\tau} \\right)}',
  seLee: 'Ro es igual a ese dividido entre pe por la suma de efe y uno menos efe partido por uno menos tau.',
  simbolos: [
    {
      id: 'S',
      tex: 'S',
      nombre: 'participaciones',
      seLee: 'ese',
      queEs: 'Lo que tiene el invitado para gastar. Lo decide quien administra la máquina.',
      unidad: null,
      minimo: 100,
      maximo: 4000,
      paso: 100,
      inicial: 1000,
      escala: 'lineal',
    },
    {
      id: 'P',
      tex: 'P',
      nombre: 'memoria que tiene',
      seLee: 'pe',
      queEs: 'Se cuenta en páginas. Aquí va en megabytes, que para comparar dos invitados da igual.',
      unidad: 'MB',
      minimo: 10,
      maximo: 1000,
      paso: 10,
      inicial: 180,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'parte que usa',
      seLee: 'efe',
      queEs: 'De toda la que tiene, cuánta toca. 0 es ninguna y 1 es toda. Se estima mirando cien páginas.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.05,
      inicial: 0.1,
      escala: 'lineal',
    },
    {
      id: 'tau',
      tex: '\\tau',
      nombre: 'tipo del impuesto',
      seLee: 'tau',
      queEs:
        'Qué parte de la memoria ociosa se puede llegar a quitar. Con 0 una página ociosa cuesta como las demás, y con 0,75, como cuatro.',
      unidad: null,
      minimo: 0,
      maximo: 0.95,
      paso: 0.05,
      inicial: 0.75,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: '\\rho',
    nombre: 'precio por página',
    seLee: 'ro',
    unidad: null,
    queEs:
      'Participaciones que está pagando por cada página, contando las ociosas más caras. Cuando falta memoria se le quita al que tenga este número más bajo.',
  },
  calcular: ({ S = 1000, P = 180, f = 0.1, tau = 0.75 }) => S / (P * (f + (1 - f) / (1 - tau))),
  ejemplo: {
    valores: { S: 1000, P: 100, f: 0.5, tau: 0.75 },
    desarrollo: [
      'Un invitado con 1000 participaciones y 100 MB, que usa la mitad.',
      'Una página ociosa cuesta como 1 / (1 − 0,75) = 4.',
      'La mitad usada cuenta como 0,5, y la ociosa, como 0,5 × 4 = 2. En total, 2,5.',
      '100 × 2,5 = 250. Es como si tuviera 250 MB.',
      '1000 / 250 = 4. Otro igual que lo usara todo pagaría 10, así que se le quita a este.',
    ],
  },
  limites:
    'Solo sirve para comparar invitados entre sí. No sabe que un invitado puede tener una memoria mínima garantizada ni que no puede recibir más de la que tiene configurada, y eso se mira aparte.',
  cita: { recurso: '03-paper-2002-waldspurger-esx-2002', lugar: '§5.2' },
};

export default ecuacion;
