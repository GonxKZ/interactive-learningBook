import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espera-exponencial',
  nombre: 'espera exponencial',
  ingles: 'exponential backoff',
  variantes: ['esperar el doble cada vez', 'backoff'],
  necesidad:
    'Repetir enseguida una llamada que ha fallado le da más trabajo a quien quizá falla por tener demasiado.',
  definicion:
    'Esperar entre un intento y el siguiente un tiempo que se dobla cada vez, hasta un tope. Se usa casi siempre con azar, eligiendo la espera entre cero y ese tiempo.',
  frontera:
    'Aleja los intentos y no los quita. Si sigue llegando gente nueva, cada persona acaba pidiendo las mismas veces, y para que la carga baje hay que limitar cuántos intentos se hacen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'presupuesto-de-reintentos',
      vinculo: 'se-distingue-de',
      explicacion: 'El presupuesto limita cuántos hay. La espera decide cuándo.',
    },
  ],
  citas: [{ recurso: '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter', lugar: 'pp. 3-5' }],
});
