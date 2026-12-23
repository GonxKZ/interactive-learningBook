import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paso-por-valor',
  nombre: 'paso por valor',
  ingles: 'call by value',
  variantes: ['pasos por valor', 'pasa por valor', 'por valor', 'call by value', 'pass by value'],
  necesidad:
    'Una función quiere trabajar con lo que le dan y usar el parámetro como una variable suya. Quien la ha llamado no quiere encontrarse sus cosas cambiadas.',
  definicion:
    'Manera de pasar un [[argumento]] en la que se calcula una vez, antes de entrar, y el resultado se guarda en una variable nueva de la función llamada, que es el [[parametro|parámetro]].',
  frontera:
    'Lo que se copia es el valor. Si el valor es una dirección, la función puede cambiar lo que haya en ella, y sigue siendo paso por valor.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-por-nombre',
      vinculo: 'alternativa-a',
      explicacion: 'Por nombre, el argumento se calcula cada vez que se usa el parámetro.',
    },
    { termino: 'parametro', vinculo: 'presupone', explicacion: 'Es la variable en la que queda el valor.' },
  ],
  citas: [
    { recurso: '05-1963-naur-backus-revised-report-algol60', lugar: '§4.7.3.1' },
    { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§4.6, p. 17' },
  ],
});
