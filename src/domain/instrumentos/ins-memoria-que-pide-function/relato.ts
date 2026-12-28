/** Lo que se cuenta en cada paso. */
import { DATOS, DE_LA_CAJA, disponer, juzgar, letraDe } from './lambda.ts';
import type { Caja, Captura } from './lambda.ts';

interface Lugar {
  readonly capturas: readonly Captura[];
  readonly caja: Caja;
}

export const bytes = (cuantos: number): string => `${String(cuantos)} ${cuantos === 1 ? 'byte' : 'bytes'}`;

/** «`b`», «`b` y `c`»: las capturas que tienen la culpa de algo. */
function nombrar(lugares: readonly number[]): string {
  const letras = lugares.map((lugar) => `\`${letraDe(lugar)}\``);
  const ultima = letras.at(-1) ?? '';
  return letras.length < 2 ? ultima : `${letras.slice(0, -1).join(', ')} y ${ultima}`;
}

const losQue = (capturas: readonly Captura[], cumple: (captura: Captura) => boolean): readonly number[] =>
  capturas.flatMap((captura, lugar) => (cumple(captura) ? [lugar] : []));

export function contarSiSeAcepta({ capturas, caja }: Lugar): string {
  const { nombre, pideCopia } = DE_LA_CAJA[caja];
  const unicos = losQue(capturas, (captura) => DATOS[captura].copia === 'no-se-puede');
  if (!pideCopia) {
    return caja === 'prestada'
      ? `\`${nombre}\` no se queda con la lambda. Le da igual lo que mida y si se puede copiar.`
      : unicos.length === 0
        ? `\`${nombre}\` no se copia, y tampoco le pide a la lambda que se pueda copiar.`
        : `\`${nombre}\` no se copia nunca, así que admite ${nombrar(unicos)}, que tampoco se ${unicos.length === 1 ? 'deja' : 'dejan'} copiar.`;
  }
  return unicos.length === 0
    ? `\`${nombre}\` se puede copiar, y por eso exige que la lambda también se pueda. Esta se puede.`
    : `\`${nombre}\` se puede copiar, y para eso tendría que copiar la lambda. Un \`std::unique_ptr\`, como ${nombrar(unicos)}, no se deja. El programa no compila.`;
}

export function contarSiCabe({ capturas, caja }: Lugar): string {
  const { hueco } = DE_LA_CAJA[caja];
  const { bytes: mide, rellenos } = disponer(capturas);
  const vacios = rellenos.reduce((suma, relleno) => suma + relleno.bytes, 0);
  const conRelleno = vacios > 0 && capturas.length > 0 ? ` De ellos, ${bytes(vacios)} son relleno.` : '';
  return mide <= hueco
    ? `La lambda mide ${bytes(mide)} y el hueco, ${String(hueco)}. Por tamaño, cabe.${conRelleno}`
    : `La lambda mide ${bytes(mide)} y el hueco, ${String(hueco)}. No cabe.${conRelleno}`;
}

export function contarSiSeLleva({ capturas, caja }: Lugar): string {
  const { nombre, pideBytes } = DE_LA_CAJA[caja];
  const delicadas = losQue(capturas, (captura) => DATOS[captura].copia !== 'los-bytes');
  if (delicadas.length === 0) {
    return 'Se puede copiar byte a byte, sin que nadie más se entere.';
  }
  if (!pideBytes) {
    return `Para llevarla dentro hay que llamar al constructor de movimiento de ${nombrar(delicadas)}. \`${nombre}\` tiene una función que lo hace.`;
  }
  // Aquí hay una sola: dos de las que no se copian byte a byte ya no caben en 16.
  return `Copiar los bytes de ${nombrar(delicadas)} no basta, porque tiene que enterarse de que hay otra copia. \`${nombre}\` mueve lo que hay en su hueco copiando los 16 bytes, así que ahí no lo quiere.`;
}

export function contarDondeQueda({ capturas, caja }: Lugar): string {
  const { bytes: mide } = disponer(capturas);
  switch (juzgar(capturas, caja).destino) {
    case 'en-el-hueco':
      return 'La lambda se queda en el hueco. No se ha pedido memoria.';
    case 'en-el-monton':
      return `Se piden ${bytes(mide)} al montón, la lambda se deja allí y en el hueco se apunta dónde.`;
    case 'donde-estaba':
      return 'En el hueco se apunta dónde está la lambda, que no se ha movido. Si desaparece, la dirección ya no vale.';
    case 'en-ningun-sitio':
      return 'No hay programa, así que no se guarda nada.';
  }
}
