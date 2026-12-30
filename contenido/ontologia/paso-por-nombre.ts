import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paso-por-nombre',
  nombre: 'paso por nombre',
  ingles: 'call by name',
  variantes: ['pasos por nombre', 'pasa por nombre', 'por nombre', 'call by name', 'pass by name'],
  necesidad:
    'Un procedimiento quiere recibir una fórmula, como `v[i]`, y calcularla él con distintos valores de `i`. Si le llega ya calculada no puede.',
  definicion:
    'Manera de pasar un [[argumento]] que da el mismo resultado que escribirlo en el cuerpo del procedimiento en cada sitio donde pone el [[parametro|parámetro]]. Se calcula cada vez que se llega a uno de esos sitios.',
  frontera:
    'Si el argumento es una variable suelta, se comporta igual que si se pasara su dirección. La diferencia se nota cuando el argumento es una cuenta, o un elemento cuyo índice cambia por el camino.',
  falsosAmigos: [
    {
      palabra: 'argumentos por nombre',
      idioma: 'es',
      aclaracion:
        'En Python, llamar a `f(ancho=3)` es pasar un argumento diciendo cómo se llama el parámetro. Se calcula una vez, como los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-por-valor',
      vinculo: 'alternativa-a',
      explicacion: 'Por valor se calcula una sola vez, al entrar.',
    },
    { termino: 'thunk', vinculo: 'se-implementa-con', explicacion: 'Es lo que se pasa en realidad.' },
  ],
  citas: [
    { recurso: '05-1960-naur-backus-report-algol60', lugar: '§4.7.3.2, pp. 308 y 309' },
    { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§4.6, p. 17' },
  ],
});
