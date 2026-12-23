import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'presupuesto-de-reintentos',
  nombre: 'presupuesto de reintentos',
  ingles: 'retry budget',
  variantes: ['presupuestos de reintentos', 'cubeta de fichas'],
  necesidad: 'Cuando todo falla, tres intentos por persona son tres veces la carga justo el peor día.',
  definicion:
    'Tope a los reintentos de un cliente entero, sumando todas sus peticiones. Mientras sean pocos se hacen, y al pasarse deja de reintentar y contesta el error.',
  frontera:
    'Sirve cuando fallan unas pocas y cuando fallan todas. Un tope por petición solo sirve en el primer caso. No es lo mismo que el presupuesto de errores, que habla de cuánto puede fallar un servicio en un mes.',
  falsosAmigos: [
    {
      palabra: 'error budget',
      idioma: 'en',
      aclaracion: 'Los errores que un servicio se permite antes de dejar de sacar versiones nuevas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espera-exponencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Una dice cuándo se repite y el otro si se puede.',
    },
  ],
  citas: [
    { recurso: '16_lib_2016_google_sre_21_handling_overload', lugar: '«Deciding to Retry»' },
    { recurso: '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter', lugar: 'p. 4' },
  ],
});
