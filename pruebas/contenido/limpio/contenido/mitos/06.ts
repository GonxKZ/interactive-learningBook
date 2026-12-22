import type { Mito } from '#dominio/mitos/mito.ts';

export default {
  id: 6,
  creencia: 'Una variable es una caja con un nombre pegado.',
  porQueConvence: 'Porque así se dibuja en las pizarras.',
  reto: {
    situacion: 'Un puntero a una variable que ya no existe.',
    pregunta: '¿Qué imprime?',
    opciones: [
      {
        texto: 'Siete',
        razonamiento: 'La caja sigue ahí.',
        ocurriria: { clase: 'exito', salida: { contiene: '7' } },
      },
      {
        texto: 'Lo detecta el sanitizador',
        razonamiento: 'La caja ya no es de nadie.',
        ocurriria: { clase: 'detectado-por', herramienta: 'address', aviso: 'stack-use-after-return' },
      },
    ],
  },
  contraejemplo: { ejemplo: 'ambito/colgante', paso: 'detectar', archivo: 'colgante.c' },
  queHaPasado: 'La variable murió al volver de la función.',
  verdad: 'Un nombre designa un objeto durante su [[pila|vida]].',
  dondeSeRompe: 'Al devolver la dirección de una variable local.',
  citas: [{ recurso: 'r-c23', lugar: '§6.2.4' }],
} satisfies Mito;
