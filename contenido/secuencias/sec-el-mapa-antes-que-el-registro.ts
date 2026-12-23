import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-el-mapa-antes-que-el-registro',
  titulo: 'Un mapa que pide número a un registro sin construir',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'arranque',
      nombre: 'El arranque',
      queEs:
        'Lo que corre antes de `main`. Construye las variables globales en el orden en que las encuentra.',
    },
    {
      id: 'mapa',
      nombre: '`mapa`',
      queEs: 'Una variable global de `mapa.cpp`. Al construirse pide un número.',
    },
    {
      id: 'registro',
      nombre: '`el_registro_global`',
      queEs: 'Una variable global de `registro.cpp`. Da números a partir del primero que le digan.',
      termino: 'singleton',
    },
  ],
  intercambios: [
    {
      id: 'ceros',
      de: 'arranque',
      a: 'registro',
      sale: 0,
      llega: 1,
      texto: 'todo a cero',
      explicacion:
        'Antes de construir nada, la memoria de las variables globales se pone a cero. `siguiente` vale 0.',
    },
    {
      id: 'construye-mapa',
      de: 'arranque',
      a: 'mapa',
      sale: 2,
      llega: 3,
      texto: 'se construye',
      explicacion: '`mapa.o` iba delante al enlazar, y sus variables van primero.',
    },
    {
      id: 'pide',
      de: 'mapa',
      a: 'registro',
      sale: 4,
      llega: 5,
      texto: 'apunta()',
      explicacion: 'La función se puede llamar aunque el objeto no se haya construido. Nadie lo comprueba.',
    },
    {
      id: 'da',
      de: 'registro',
      a: 'mapa',
      sale: 6,
      llega: 7,
      texto: '0',
      explicacion: 'Es lo que había en su sitio. `siguiente` pasa a valer 1.',
    },
    {
      id: 'construye-registro',
      de: 'arranque',
      a: 'registro',
      sale: 8,
      llega: 9,
      texto: 'se construye',
      explicacion: 'Ahora sí corre su constructor, que escribe un 100 encima del 1.',
    },
  ],
  actividades: [
    {
      id: 'sin-construir',
      de: 'registro',
      desde: 1,
      hasta: 9,
      texto: 'Sin construir',
      explicacion: 'Tiene su sitio en la memoria, lleno de ceros, y todavía no es un registro.',
      espera: true,
    },
    {
      id: 'con-cien',
      de: 'registro',
      desde: 9,
      hasta: 11,
      texto: 'Da el 100',
      explicacion: 'Desde aquí funciona bien, y el 0 que ya ha dado no se puede recoger.',
      espera: false,
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.3.2, párr. 2, y §6.9.3.3, párr. 3' }],
};

export default secuencia;
