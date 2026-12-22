/**
 * Una tira de memoria que se lee a la vez como números y como texto.
 *
 * La ficha y las escenas van sin anotar a propósito: `comparar` y `describir` son del contrato nuevo de
 * los laboratorios, y así el instrumento vale para los dos mientras el nuevo no esté en `main`.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { ConfiguracionDelVisor, Lectura } from './estado.ts';
import { motor } from './motor.ts';
import { codificar } from './texto.ts';

const leerComo = (como: Lectura) => ({ tipo: 'leer-como', como }) as const;

const PALABRA: ConfiguracionDelVisor = {
  bytes: codificar('hola'),
  cursor: 0,
  orden: 'little',
  como: 'latin-1',
  guion: (['utf-8', 'u8', 'u16', 'u32', 'u64', 'f32', 'f64'] as const).map(leerComo),
};

export const hola = {
  id: 'hola',
  titulo: 'Ocho maneras de leer «hola»',
  invitacion:
    'Los cuatro primeros bytes son una palabra. Pasa por las ocho lecturas y mira que los bytes no se mueven.',
  configuracion: PALABRA,
  horizonte: 7,
  fotogramas: [0, 4, 7],
};

const OCHENTA: ConfiguracionDelVisor = {
  bytes: [80, 0, 0, 0],
  cursor: 0,
  orden: 'little',
  como: 'u32',
  guion: [leerComo('u16'), leerComo('u8')],
};

export const losDosOrdenes = {
  id: 'los-dos-ordenes',
  titulo: 'Un 80 leído por los dos extremos',
  invitacion:
    'Los bytes son iguales en los dos lados. Lee el número con cuatro bytes, con dos y con uno, y fíjate en cuál de los dos sigue siendo 80.',
  configuracion: OCHENTA,
  comparar: {
    rotulos: ['Little-endian', 'Big-endian'] as const,
    configuracion: { ...OCHENTA, orden: 'big' } as const,
  },
  horizonte: 2,
  fotogramas: [0, 1, 2],
};

const EN_EL_CAFE: ConfiguracionDelVisor = {
  bytes: codificar('café'),
  cursor: 0,
  orden: 'little',
  como: 'utf-8',
  guion: [
    leerComo('latin-1'),
    { tipo: 'romper' },
    { tipo: 'romper' },
    { tipo: 'arreglar' },
    { tipo: 'arreglar' },
    leerComo('utf-8'),
  ],
};

export const cafe = {
  id: 'cafe',
  titulo: 'Un café que se rompe y se arregla',
  invitacion:
    'Léelo como Latin-1 y guarda lo que sale. Hazlo otra vez. Después deshaz las dos vueltas. Lo que va entre ‹ › es un código que no tiene dibujo.',
  configuracion: EN_EL_CAFE,
  horizonte: 6,
  fotogramas: [0, 1, 2, 6],
};

const ficha = {
  id: motor.id,
  titulo: 'Los mismos bytes, leídos de ocho maneras',
  resumen:
    'Dieciséis bytes de memoria que se leen como enteros, como números con decimales y como texto, en los dos órdenes.',
  representa: [
    'Las lecturas que haría un programa en C con `memcpy` en una máquina little-endian y en una big-endian.',
    'El descodificador estricto de UTF-8 que pide la norma, con el lugar donde empieza lo primero que no es un carácter y el motivo.',
    'Los textos de C, que acaban en el primer byte a cero.',
  ] as const,
  omite: [
    'La alineación. Aquí se puede leer un `double` desde cualquier byte, y en C habría que copiarlo antes a su sitio.',
    'Las demás codificaciones. Solo están UTF-8 y Latin-1, que son las del café.',
    'Cómo se reparten los bits de un número con decimales, que tiene su propio capítulo.',
  ] as const,
  fuentes: [
    { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.6' },
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§3 y §4' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.1' },
  ] as const,
};

export const instrumento = {
  ficha,
  motor,
  escenarios: [hola, losDosOrdenes, cafe] as const,
};

export default registrar(instrumento);
