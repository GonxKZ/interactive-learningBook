/** Lo que se cuenta de cada lectura. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { campoDe } from './mensajes.ts';
import type { Campo, Masa } from './mensajes.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

export const enHexadecimal = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');

/** Lo que vale un campo. Un color se entiende mejor en hexadecimal. */
export const escrito = (campo: Campo, valor: number): string =>
  campo === 'color' ? `0x${valor.toString(16).toUpperCase()}` : numeroEscrito(valor);

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const conA = (nombre: string): string => (nombre.startsWith('el ') ? `a${nombre.slice(1)}` : `a ${nombre}`);
export const conDe = (nombre: string): string => (nombre.startsWith('el ') ? `d${nombre}` : `de ${nombre}`);

type DeLectura = Extract<Suceso, { tipo: 'lee' }>;

function valor({ configuracion: { formato, campo, masa }, bytes, dice }: DeLectura): string {
  const { nombre } = campoDe(campo);
  const suyo = campo === 'color' ? `\`${escrito(campo, dice)}\`` : escrito(campo, dice);
  if (formato === 'flat' || campo !== 'masa')
    return `Estos cuatro bytes son ${nombre}, ${suyo}.${formato === 'capn' && dice === 0 ? ' Está escrita.' : ''}`;
  if (masa === '2.5')
    return `Pone \`${enHexadecimal(bytes)}\`, que no es la masa. Con el XOR sale, y es ${suyo}.`;
  const sale = `Hay cuatro ceros. Con el XOR sale un ${suyo}`;
  return masa === 'sin'
    ? `${sale}, lo que dice el esquema. No se entera de que la masa no está.`
    : `${sale}. Son los mismos bytes que si no la hubieran puesto.`;
}

/** Por qué no está la masa. Lo sabe quien cuenta la historia, y no quien lee los bytes. */
const noSeGuardo = (masa: Masa, delEsquema: string): string =>
  masa === '1'
    ? 'Quien lo escribió puso un 1, y como es lo que dice el esquema no se guardó. Son los mismos bytes que si no la conociera.'
    : `Quien lo escribió no la conocía, y vale ${delEsquema}.`;

function lee(lectura: DeLectura): string {
  const { clase, dice, saltos, sale, configuracion } = lectura;
  const { nombre, defecto, puesto } = campoDe(configuracion.campo);
  const ultimo = saltos.at(-1);
  const hasta = String(ultimo?.hasta ?? 0);
  const delEsquema = `lo que dice el esquema, ${escrito(configuracion.campo, defecto)}`;
  switch (clase) {
    case 'raiz':
      return `Los cuatro primeros bytes dicen ${String(dice)}. La tabla empieza ${String(dice)} más allá, en el ${hasta}.`;
    case 'a-la-lista':
      return `La tabla empieza por lo que hay que retroceder para llegar a su lista, ${String(dice)}. Está en el ${hasta}.`;
    case 'largo': {
      const donde = String(4 + 2 * puesto);
      return sale === null
        ? `La lista mide ${String(dice)} bytes. ${conMayuscula(conA(nombre))} le toca el puesto que hay a ${donde} de su principio, y llega. Está en el ${hasta}.`
        : `La lista mide ${String(dice)} bytes, y el puesto ${conDe(nombre)} tendría que estar a ${donde}. No llega. ${noSeGuardo(configuracion.masa, delEsquema)}`;
    }
    case 'puesto':
      return sale === null
        ? `Dice que ${nombre} está a ${String(dice)} del principio de la tabla, en el ${hasta}.`
        : `Hay un 0, así que no está. Quien lo escribió conocía ${nombre}, y o no la puso o puso un 0, que es lo que dice el esquema.`;
    case 'cabecera':
      return `Hay un segmento de ${String(dice)} palabras, de 8 bytes cada una. Empieza aquí detrás, en el ${hasta}.`;
    case 'puntero': {
      const estructura = String(saltos[0]?.hasta ?? 0);
      const lleva = `Lleva a una estructura que empieza justo detrás, en el ${estructura}, con ${String(dice)} palabras de datos.`;
      return puesto === 0
        ? `${lleva} ${conMayuscula(nombre)} va siempre lo primero.`
        : `${lleva} ${conMayuscula(nombre)} está siempre a ${String(ultimo?.cuanto ?? 0)} de su principio, en el ${hasta}.`;
    }
    case 'valor':
      return valor(lectura);
  }
}

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: 'Ya se sabe cuánto vale.', piezas: ['sale'] };
  const { desde, saltos, sale } = suceso;
  // Lo que se ha leído, y de dónde sale la distancia: la de un campo se cuenta desde el principio de la tabla.
  const sitios = new Set([desde, ...saltos.map((salto) => salto.desde)]);
  return {
    texto: lee(suceso),
    piezas: [...[...sitios].map((sitio) => `trozo/${String(sitio)}`), ...(sale === null ? [] : ['sale'])],
  };
}

export function describir(_: Accion, { camino, hechas }: Estado): string {
  const toca = camino[hechas];
  if (toca === undefined) return 'No queda nada que leer';
  const { desde, bytes } = toca;
  return `Leer los ${bytes.length === 2 ? 'dos' : bytes.length === 4 ? 'cuatro' : 'ocho'} bytes del ${String(desde)}`;
}
