import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlace-con-perdidas-justas',
  nombre: 'enlace con pérdidas justas',
  ingles: 'fair-loss link',
  variantes: ['pérdidas justas', 'fair-loss'],
  necesidad:
    'Para demostrar que un protocolo funciona hay que decir qué puede hacer la red. Si pudiera tirarlo todo para siempre, no funcionaría ninguno.',
  definicion:
    'Enlace que puede perder, repetir y desordenar mensajes, y en el que uno que se reenvía sin parar acaba llegando.',
  frontera:
    'No dice cuánto hay que insistir ni pone un límite de tiempo. Un corte de una semana cabe, y uno que no se arregla nunca no.',
  falsosAmigos: [
    {
      palabra: 'fair',
      idioma: 'en',
      aclaracion:
        'Aquí no tiene que ver con repartir por igual. Quiere decir que la mala suerte no dura siempre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'detector-de-fallos',
      vinculo: 'se-distingue-de',
      explicacion:
        'El enlace dice qué les pasa a los mensajes, y el detector intenta adivinar qué les pasa a las máquinas.',
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§2.3, p. 18' }],
});
