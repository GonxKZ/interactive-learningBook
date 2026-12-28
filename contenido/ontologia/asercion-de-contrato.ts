import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asercion-de-contrato',
  nombre: 'aserción de contrato',
  ingles: 'contract assertion',
  variantes: ['aserciones de contrato', 'contract assertion', 'contract assertions'],
  necesidad: 'Un contrato escrito en un comentario no avisa cuando alguien no lo cumple.',
  definicion:
    'Una condición escrita con `pre`, `post` o `contract_assert`, que tiene que ser verdadera al entrar en una función, al salir de ella o al pasar por ese punto.',
  frontera:
    'Que esté escrita no quiere decir que se compruebe. Eso lo decide la semántica con la que se evalúe.',
  falsosAmigos: [
    {
      palabra: 'static_assert',
      idioma: 'en',
      aclaracion: 'Se comprueba al compilar, siempre, y solo con valores que ya se saben entonces.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'contrato', vinculo: 'parte-de', explicacion: 'Escribe una de sus condiciones.' },
    {
      termino: 'semantica-de-evaluacion',
      vinculo: 'presupone',
      explicacion: 'Decide si se mira y qué pasa si es falsa.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.11.1' },
    { recurso: '08-paper-2025-berne-p2900r14-contracts', lugar: '§2.2' },
  ],
});
