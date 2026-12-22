import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

export default {
  id: 'sec-llamada',
  titulo: 'Una llamada y su vuelta',
  unidadDeTiempo: null,
  participantes: [
    { id: 'quien-llama', nombre: 'Quien llama', queEs: 'La función que llama.' },
    { id: 'llamada', nombre: 'Llamada', queEs: 'La función llamada.', termino: 'pila' },
  ],
  intercambios: [
    { id: 'ida', de: 'quien-llama', a: 'llamada', sale: 0, llega: 1, texto: 'call', explicacion: 'Salta.' },
  ],
  actividades: [],
  citas: [{ recurso: 'r-cpp23', lugar: '§7.6.1.3' }],
} satisfies Secuencia;
