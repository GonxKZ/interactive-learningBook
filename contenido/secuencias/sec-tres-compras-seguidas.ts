import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los paquetes son los de `ver.py seguidas`. Entre el sexto y el séptimo pasan 150 ms. */
const secuencia: Secuencia = {
  id: 'sec-tres-compras-seguidas',
  titulo: 'Tres compras seguidas, y quién confirma a quién',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'cliente',
      nombre: 'Cliente',
      queEs: 'Compra una entrada para Ana, otra para Bea y otra para Caro.',
    },
    {
      id: 'servidor',
      nombre: 'Servidor',
      queEs: 'Guarda el último resultado hasta que sabe que ha llegado.',
    },
  ],
  intercambios: [
    {
      id: 'llamada-1',
      de: 'cliente',
      a: 'servidor',
      sale: 0,
      llega: 1,
      texto: 'llamada 1, ana',
      explicacion: 'El servidor no conocía a este cliente. Con esto ya hay conexión.',
    },
    {
      id: 'resultado-1',
      de: 'servidor',
      a: 'cliente',
      sale: 1,
      llega: 2,
      texto: 'resultado 1, butaca 1',
      explicacion: 'Confirma la llamada 1. Si hay respuesta es que llegó.',
    },
    {
      id: 'llamada-2',
      de: 'cliente',
      a: 'servidor',
      sale: 2,
      llega: 3,
      texto: 'llamada 2, bea',
      explicacion:
        'Confirma el resultado 1. Un cliente no llama otra vez hasta que tiene lo anterior, así que el servidor ya puede olvidarlo.',
    },
    {
      id: 'resultado-2',
      de: 'servidor',
      a: 'cliente',
      sale: 3,
      llega: 4,
      texto: 'resultado 2, butaca 2',
      explicacion: 'Confirma la llamada 2.',
    },
    {
      id: 'llamada-3',
      de: 'cliente',
      a: 'servidor',
      sale: 4,
      llega: 5,
      texto: 'llamada 3, caro',
      explicacion: 'Confirma el resultado 2.',
    },
    {
      id: 'resultado-3',
      de: 'servidor',
      a: 'cliente',
      sale: 5,
      llega: 6,
      texto: 'resultado 3, butaca 3',
      explicacion: 'Confirma la llamada 3. A este no lo confirma nadie, porque no hay una cuarta compra.',
    },
    {
      id: 'repite-3',
      de: 'servidor',
      a: 'cliente',
      sale: 8,
      llega: 9,
      texto: 'resultado 3, pide acuse',
      explicacion: 'Han pasado 150 ms sin noticias. Lo repite, y esta vez pide que le contesten.',
    },
    {
      id: 'acuse-3',
      de: 'cliente',
      a: 'servidor',
      sale: 9,
      llega: 10,
      texto: 'acuse 3',
      explicacion: 'El único paquete de los ocho que no lleva nada más que un «recibido».',
    },
  ],
  actividades: [
    {
      id: 'guarda-3',
      de: 'servidor',
      desde: 5,
      hasta: 10,
      texto: 'guarda el resultado 3',
      explicacion: 'No puede tirarlo hasta saber que ha llegado, por si tiene que repetirlo.',
      espera: true,
    },
  ],
  citas: [
    { recurso: '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls', lugar: 'p. 14 y figura 3' },
  ],
};

export default secuencia;
