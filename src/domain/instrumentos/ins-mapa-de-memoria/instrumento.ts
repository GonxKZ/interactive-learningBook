import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { enHexadecimal } from '#dominio/cortex-m/mapa.ts';
import type { Accion, Configuracion, Estado, Pedido, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const leer = (direccion: number): Pedido => ({ clase: 'leer', direccion, valor: 0 });
const escribir = (direccion: number, valor: number): Pedido => ({ clase: 'escribir', direccion, valor });
const ejecutar = (direccion: number): Pedido => ({ clase: 'ejecutar', direccion, valor: 0 });

const fallos = ({ estado }: Final<Estado>): number =>
  estado.hechos.filter(({ fallo }) => fallo !== null).length;

const BANDERAS = 0x20000100;
const ALIAS_DEL_BIT_5 = 0x22002014;
const banderas = ({ estado }: Final<Estado>): string =>
  enHexadecimal(estado.palabras.find(({ direccion }) => direccion === BANDERAS)?.valor ?? 0);
const VALORES = ['0x00000001', '0x00000020', '0x00000021', '0x00000003'] as const;
const cualDe = (valor: string): number => VALORES.findIndex((candidato) => candidato === valor);

export const mesaDelMapa: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-mapa-de-memoria',
    titulo: 'Quién contesta en cada dirección',
    resumen:
      'Un STM32F429 por dentro: escribes una dirección, y el modelo dice en qué región cae, si es el alias de un bit y qué circuito contesta.',
    representa: [
      'Las siete regiones de un Cortex-M4, dónde empiezan y acaban, y desde cuáles se pueden ejecutar instrucciones.',
      'Los alias de los bits en la SRAM y en los periféricos, con la fórmula del manual.',
      'El sitio y el tamaño de la flash, la SRAM y el puerto A de un STM32F429.',
    ],
    omite: [
      'Otros 64 KiB de SRAM que el STM32F429 tiene en otra parte del mapa. Aquí, en esas direcciones, no contesta nadie.',
      'Casi todos los periféricos del chip, que son decenas. Donde el modelo dice que nadie contesta puede haber uno.',
      'La copia de la flash que aparece en la dirección 0 al arrancar, que es asunto del capítulo siguiente.',
      'Los accesos de uno y de dos bytes. Aquí se lee y se escribe siempre la palabra entera que contiene la dirección.',
      'Los registros que cambian solos o en los que no se puede escribir. El puerto A del modelo guarda lo que le den.',
    ],
    fuentes: [
      { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.3 y §2.2.5, pp. 2-14 a 2-17' },
      { recurso: 'cpq-2026-bare-metal-guide', lugar: 'Memory and registers' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'regiones',
      titulo: 'Cinco direcciones',
      invitacion:
        'El chip tiene 192 KiB de SRAM desde 0x20000000, y el programa pide cinco cosas seguidas. Mira en qué región cae cada dirección y quién contesta. Después escribe las tuyas.',
      configuracion: {
        accesos: [
          ejecutar(0x08000100),
          escribir(0x20000000, 42),
          leer(0x20030000),
          escribir(0x40020014, 32),
          ejecutar(0x40020014),
        ],
        palabras: [],
      },
      horizonte: 24,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos de estos cinco accesos acaban en un fallo?',
        opciones: ['Ninguno', '1', '2', '3'],
        correcta: ([final]) => fallos(final),
        explicacion: ([final]) =>
          `Fallan ${fallos(final)}. 0x20030000 cae en la región de la SRAM, pero es la primera dirección después de los 192 KiB que hay de verdad. Y en 0x40020014 está el puerto A, que deja escribir y leer, pero desde los periféricos no se pueden ejecutar instrucciones.`,
      },
      fotogramas: [0, 2, 4, 6, 10],
    },
    {
      id: 'un-bit',
      titulo: 'Encender el bit 5',
      invitacion:
        'La palabra 0x20000100 empieza valiendo 1. Una historia escribe un 1 en el alias del bit 5 y la otra escribe 32 en la palabra.',
      configuracion: {
        accesos: [escribir(ALIAS_DEL_BIT_5, 1)],
        palabras: [{ direccion: BANDERAS, valor: 1 }],
      },
      comparar: {
        rotulos: ['Por el alias', 'La palabra entera'],
        configuracion: {
          accesos: [escribir(BANDERAS, 32)],
          palabras: [{ direccion: BANDERAS, valor: 1 }],
        },
      },
      horizonte: 24,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto vale la palabra después de escribir un 1 en el alias del bit 5?',
        opciones: VALORES,
        correcta: ([conAlias]) => cualDe(banderas(conAlias)),
        explicacion: ([conAlias, entera]) =>
          `Vale ${banderas(conAlias)}. Se ha encendido el bit 5 y el bit 0 sigue como estaba. Al escribir 32 en la palabra entera queda ${banderas(entera)}: el bit 5 está encendido, y el bit 0 se ha perdido por el camino.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDelMapa);
