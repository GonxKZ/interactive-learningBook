import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-del-reinicio-a-main',
  titulo: 'De la corriente a `main`',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'procesador',
      nombre: 'El procesador',
      queEs: 'Acaba de salir del reinicio. Solo sabe leer dos palabras.',
    },
    {
      id: 'flash',
      nombre: 'La flash',
      queEs: 'Tiene grabados los 260 bytes del programa desde antes de encender.',
      termino: 'memoria-flash',
    },
    {
      id: 'sram',
      nombre: 'La SRAM',
      queEs: 'Trae ruido. Aquí tienen que estar las variables cuando empiece `main`.',
    },
  ],
  intercambios: [
    {
      id: 'lee-la-pila',
      de: 'flash',
      a: 'procesador',
      sale: 1,
      llega: 2,
      texto: 'palabra 0: 0x20002000',
      explicacion: 'Va al puntero de pila. Es la dirección que sigue al último byte de la SRAM.',
    },
    {
      id: 'lee-la-entrada',
      de: 'flash',
      a: 'procesador',
      sale: 3,
      llega: 4,
      texto: 'palabra 1: 0x0800008D',
      explicacion:
        'Va al contador de programa. El 1 del final dice que lo que hay allí son instrucciones de Thumb, y no forma parte de la dirección.',
    },
    {
      id: 'copia',
      de: 'flash',
      a: 'sram',
      sale: 6,
      llega: 7,
      texto: 'los 32 bytes de la caja',
      explicacion:
        '`arrancar` los lee de 0x080000E4 y los escribe en 0x20000000, de cuatro en cuatro. Son ocho vueltas.',
    },
    {
      id: 'ceros',
      de: 'procesador',
      a: 'sram',
      sale: 8,
      llega: 9,
      texto: '8 bytes a cero',
      explicacion: 'Son `pasos` y `huella`. No hay nada que copiar, porque ya se sabe cuánto valen.',
    },
  ],
  actividades: [
    {
      id: 'arrancar',
      de: 'procesador',
      desde: 5,
      hasta: 10,
      texto: 'arrancar',
      explicacion: 'La primera función del programa. Se ejecuta una vez y no la ha llamado nadie.',
      espera: false,
    },
    {
      id: 'main',
      de: 'procesador',
      desde: 11,
      hasta: 14,
      texto: 'main',
      explicacion:
        'Encuentra la caja en su sitio y `pasos` a cero, como dice la norma de C que tiene que ser.',
      espera: false,
    },
  ],
  citas: [{ recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.1.3, p. 2-4' }],
};

export default secuencia;
