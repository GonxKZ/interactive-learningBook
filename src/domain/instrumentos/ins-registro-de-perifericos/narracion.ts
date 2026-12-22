/** Lo que se cuenta de cada paso. */
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import type { Suceso } from './estado.ts';
import { elByte, lasLuces, loQuePasaFuera, losAvisos, losBits, segun } from './palabras.ts';
import { enCifras, loQueVale } from './programa.ts';

type De<Tipo extends Suceso['tipo']> = Extract<Suceso, { tipo: Tipo }>;

function alLeer({ registro, valor, habiaLetra }: De<'lee'>): string {
  const lee = `El programa lee ${registro}`;
  if (registro === 'PONER') return `${lee} y ve 0, porque en ese registro solo se escribe.`;
  if (registro !== 'DATO') return `${lee} y ve ${loQueVale(registro, valor)}.`;
  if (!habiaLetra) return `${lee} y no hay ninguna letra nueva. Ve lo último que había, ${enCifras(valor)}.`;
  const letra = elByte(valor);
  const cual = letra.startsWith('la letra') ? `${enCifras(valor)}, ${letra}` : letra;
  return `${lee} y se lleva ${cual}. El bit 0 de ESTADO baja solo.`;
}

function alPreguntar({ registro, bits, sale }: De<'pregunta'>): string {
  if (bits === 0) {
    return `El programa lee ${registro} y no mira ningún bit, así que nunca encontrará un 1 y vuelve a leer.`;
  }
  const mira = `El programa mira ${losBits(bits)} de ${registro}.`;
  return sale
    ? `${mira} ${segun(bits, 'Está a 1', 'Hay alguno a 1')} y sale del bucle.`
    : `${mira} ${segun(bits, 'Está a 0', 'Están a 0')} y vuelve a mirar.`;
}

function alDecidir({ registro, valor, sale, conCopia }: De<'decide'>): string {
  const vale = loQueVale(registro, valor);
  return conCopia
    ? `El compilador da por hecho que ${registro} no cambia y no hace que se vuelva a leer. La copia vale ${vale} y ${
        sale ? 'el programa sale del bucle.' : 'el bucle da vueltas para siempre.'
      }`
    : `El compilador cuenta con que ${registro} vale ${vale} y no hace que se vuelva a leer. ${
        sale ? 'El programa sale del bucle.' : 'El bucle da vueltas para siempre.'
      }`;
}

function enLasLuces({ pone, quita, pisa, conCopia }: De<'escribe'>): string {
  const cuando = conCopia ? 'después de la lectura' : 'mientras tanto';
  const frases = [
    pone === 0 ? '' : `Enciende ${lasLuces(pone)}.`,
    quita === 0 ? '' : `Apaga ${lasLuces(quita)}.`,
    pisa === 0
      ? ''
      : `Apaga ${lasLuces(pisa)}, que se ${segun(pisa, 'había', 'habían')} encendido ${cuando}.`,
  ].filter((frase) => frase !== '');
  return frases.length === 0 ? 'Las luces se quedan como estaban.' : frases.join(' ');
}

function enLosAvisos({ valor, quita, pisa, siguen }: De<'escribe'>): string {
  if (valor === 0) return 'Los ceros no tocan nada, así que los avisos siguen como estaban.';
  const frases = [
    quita === 0 ? '' : `Borra ${losAvisos(quita)}.`,
    pisa === 0 ? '' : `Se lleva por delante ${losAvisos(pisa)}, que nadie ha atendido.`,
    siguen === 0
      ? ''
      : `En ese número, ${losAvisos(siguen)} ${segun(siguen, 'lleva un 0 y sigue pendiente', 'llevan un 0 y siguen pendientes')}.`,
  ].filter((frase) => frase !== '');
  return frases.length === 0 ? 'No había nada que borrar ahí.' : frases.join(' ');
}

function alEscribir(suceso: De<'escribe'>): string {
  const { registro, valor } = suceso;
  const escribe = `El programa escribe ${loQueVale(registro, valor)} en ${registro}`;
  switch (registro) {
    case 'LUCES':
    case 'PONER':
      return `${escribe}. ${enLasLuces(suceso)}`;
    case 'AVISOS':
      return `${escribe}. ${enLosAvisos(suceso)}`;
    case 'ESTADO':
      return `${escribe}, que solo se lee. No pasa nada.`;
    case 'DATO':
      return `${escribe}. Por el cable sale ${elByte(valor)}.`;
  }
}

function alOcurrir({ suceso, cambia }: De<'ocurre'>): string {
  const pasa = loQuePasaFuera(suceso);
  switch (suceso.tipo) {
    case 'enciende':
      return cambia
        ? `${pasa}.`
        : `${pasa}, que ya ${segun(suceso.bits, 'estaba encendida', 'estaban encendidas')}.`;
    case 'avisa':
      return cambia
        ? `${pasa} y AVISOS lo apunta en el bit ${suceso.pata}.`
        : `${pasa}, que ya tenía un aviso pendiente. Los dos cambios quedan en uno.`;
    case 'letra':
      return `${pasa}. El bit 0 de ESTADO sube.`;
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'lee':
      return alLeer(suceso);
    case 'pregunta':
      return alPreguntar(suceso);
    case 'decide':
      return alDecidir(suceso);
    case 'escribe':
      return alEscribir(suceso);
    case 'ocurre':
      return alOcurrir(suceso);
    case 'letra-perdida':
      return `Llega ${elByte(suceso.letra)} y nadie ha recogido la anterior. La nueva se pierde.`;
    case 'atascado':
      return `El programa sigue en el bucle y no vuelve a mirar ${suceso.registro}.`;
    case 'terminado':
      return 'El programa ya ha terminado.';
    case 'imposible':
      return 'Eso no puede ocurrir aquí. Hay ocho luces, ocho patas numeradas del 0 al 7 y letras de un byte.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
