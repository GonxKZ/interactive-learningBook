import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evaluacion-estricta',
  nombre: 'evaluación estricta',
  ingles: 'strict evaluation',
  variantes: ['estricta', 'estricto', 'estrictos', 'eager evaluation', 'call by value', 'paso por valor'],
  necesidad:
    'Una función recibe argumentos que son cuentas. Hay que decidir si se hacen antes de entrar en ella o después.',
  definicion: 'Calcular los argumentos antes de entrar en la función, los use o no.',
  frontera:
    'Se sabe cuándo se hace cada cuenta, y eso es lo que permite que una cuenta lea un archivo o escriba en pantalla. A cambio, si un argumento no se usa se ha trabajado en balde, y si no acaba nunca, la llamada tampoco.',
  falsosAmigos: [
    {
      palabra: 'paso por valor',
      idioma: 'es',
      aclaracion:
        'También quiere decir que la función recibe una copia y no puede cambiar la variable de quien llama. Son dos cosas distintas, y casi siempre van juntas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'evaluacion-perezosa',
      vinculo: 'alternativa-a',
      explicacion: 'Espera a que alguien use el argumento.',
    },
  ],
  citas: [
    {
      recurso: '09-1987-peyton-jones-implementation-of-functional-programming-languages',
      lugar: 'pp. 193 y 194',
    },
  ],
});
