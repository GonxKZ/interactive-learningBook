import { palabraDe } from './bits.ts';
import { frase } from './frases.ts';
import { camposCortos, camposLargos } from './riscv-campos.ts';
import { escribir } from './riscv-escribir.ts';
import { leerCorta, leerLarga } from './riscv-leer.ts';
import type { Lectura } from './tipos.ts';

const SIN_LEER =
  'No es ninguna de las que sabe leer este decodificador, que en RISC-V llega a los enteros, las multiplicaciones, las atómicas y las comprimidas.';

export function decodificarRiscv(bytes: readonly number[], direccion: bigint): Lectura {
  const [primero] = bytes;
  if (primero === undefined) return { tipo: 'incompleta', motivo: 'No quedan bytes que leer.' };
  // Los dos bits de menos peso dicen cuánto mide.
  const largo = (primero & 3) === 3 ? 4 : 2;
  if (bytes.length < largo) {
    return {
      tipo: 'incompleta',
      motivo: `Sus dos primeros bits dicen que mide ${largo} bytes, y aquí quedan ${bytes.length}.`,
    };
  }
  const suyos = bytes.slice(0, largo);
  const palabra = palabraDe(suyos);
  if (largo === 2 && palabra === 0) {
    return {
      tipo: 'desconocida',
      motivo: 'Dieciséis ceros no son una instrucción, para que ejecutar memoria vacía se note enseguida.',
    };
  }
  const leido = largo === 4 ? leerLarga(palabra) : leerCorta(palabra);
  if (leido === null) return { tipo: 'desconocida', motivo: SIN_LEER };
  const { texto, hace } = escribir(leido, direccion);
  const campos = largo === 4 ? camposLargos(suyos, palabra, leido) : camposCortos(suyos, palabra, leido);
  const pierde = /\ben zero\b/u.test(hace) ? '. El resultado se pierde, porque zero vale siempre 0' : '';
  return { tipo: 'instruccion', largo, texto, hace: frase(`${hace}${pierde}`), campos };
}
