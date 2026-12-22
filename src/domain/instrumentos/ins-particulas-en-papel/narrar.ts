/** Lo que se cuenta de cada cosa que pasa en la caja, con las piezas a las que les ha pasado. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { dibujar } from './caja.ts';
import { CONJETURAS } from './conjeturas.ts';
import type { Suceso } from './estado.ts';
import {
  comoPonerla,
  conMillares,
  enumerar,
  escribirCuenta,
  escribirNumero,
  haciaDonde,
} from './palabras.ts';
import { idDeParticula } from './piezas.ts';

const con = (texto: string, ...piezas: readonly string[]): Narracion => ({ texto, piezas });
const particulas = (nombres: readonly string[]): readonly string[] => nombres.map(idDeParticula);

/**
 * Lo que ha dado cada uno de los tres pasos de la demostración. Un fallo se cuenta con lo que hay que hacer para verlo.
 * Con el dibujo no basta, porque no dice cuál es cada partícula ni hacia dónde va.
 */
function contarPrueba({
  paso,
  inicial,
  examen,
  cuando,
}: Extract<Suceso, { readonly tipo: 'probado' }>): string {
  if (paso === 1) {
    return examen.valeAlEmpezar
      ? 'Primer paso. En t = 0 la frase es cierta.'
      : 'Primer paso. En t = 0 la frase es falsa, así que no puede ser un invariante de esta caja.';
  }
  if (paso === 2) {
    const { contraejemplo, estados } = examen;
    if (contraejemplo === null) {
      return `Segundo paso. La conserva. Se han mirado los ${conMillares(estados)} estados, y todos los que la cumplen la siguen cumpliendo un paso después.`;
    }
    const roto = `\`${dibujar(contraejemplo.despues)}\``;
    return cuando === null
      ? `Segundo paso. No la conserva. ${comoPonerla(inicial, contraejemplo.antes)} La frase se cumple, y un paso después, en ${roto}, ya no. La caja que tenías no pasa nunca por ese estado, pero la frase no lo sabe.`
      : `Segundo paso. No la conserva. Le pasa a esta misma caja. En t = ${cuando - 1} se cumple, y en t = ${cuando}, en ${roto}, ya no.`;
  }
  const { juntaAA } = examen;
  if (juntaAA === null) {
    return 'Tercer paso. De la frase sale lo que se quería. En ningún estado que la cumpla comparte A su casilla.';
  }
  const [a, ...otras] = juntaAA.particulas;
  const compania = otras.filter(({ x }) => x === a?.x).map(({ nombre }) => nombre);
  return `Tercer paso. La frase se queda corta. ${comoPonerla(inicial, juntaAA)} La frase se cumple, y A está con ${enumerar(compania)} en la casilla ${a?.x ?? 0}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'avanzan':
      return con(
        `En t = ${suceso.t} cada una ha avanzado una casilla.`,
        ...particulas(suceso.nombres).flatMap((id) => [id, `${id}/x`]),
      );
    case 'rebota': {
      const id = idDeParticula(suceso.nombre);
      return con(
        `${suceso.nombre} estaba en la ${suceso.desde} y ${escribirCuenta(suceso.desde, suceso.v)} cae fuera. Cambia de sentido y pasa a la ${suceso.hasta}.`,
        id,
        `${id}/v`,
      );
    }
    case 'se-sale':
      return con(
        `${suceso.nombre} se ha salido de la caja. Le toca la casilla ${escribirNumero(suceso.casilla)}, que no existe.`,
        idDeParticula(suceso.nombre),
      );
    case 'coinciden':
      return con(
        `${enumerar(suceso.nombres)} están juntas en la casilla ${escribirNumero(suceso.casilla)}.`,
        ...particulas(suceso.nombres),
      );
    case 'se-cruzan': {
      const [una, otra] = suceso.casillas;
      return con(
        `${enumerar(suceso.nombres)} se han cambiado la casilla, la ${escribirNumero(una)} por la ${escribirNumero(otra)}, y en ningún instante han estado juntas.`,
        ...particulas(suceso.nombres),
      );
    }
    case 'mismo-dibujo':
      return {
        texto:
          suceso.porque === 'sentidos'
            ? 'El dibujo es el de t = 0, pero no el estado, porque alguna va hacia el otro lado.'
            : 'El dibujo es el de t = 0, pero no el estado, porque en alguna casilla hay otra partícula.',
      };
    case 'se-repite':
      return {
        texto: `Todo está como en t = ${suceso.como}. Desde aquí se repite lo mismo cada ${suceso.periodo} pasos.`,
      };
    case 'puesta':
      return {
        texto: `${suceso.nombre} sale ahora de la casilla ${suceso.casilla}, y todo vuelve a empezar en t = 0.`,
      };
    case 'girada':
      return {
        texto: `${suceso.nombre} sale ahora hacia ${haciaDonde(suceso.v)}, y todo vuelve a empezar en t = 0.`,
      };
    case 'ya-estaba':
      return { texto: `${suceso.nombre} ya salía de la casilla ${suceso.casilla}.` };
    case 'no-cabe': {
      const caja = `La caja va de la 0 a la ${suceso.ancho - 1}.`;
      return {
        texto: Number.isInteger(suceso.casilla)
          ? `La casilla ${escribirNumero(suceso.casilla)} no existe. ${caja}`
          : `No hay medias casillas. ${caja}`,
      };
    }
    case 'no-esta':
      return { texto: `En esta caja no hay ninguna partícula ${suceso.nombre}.` };
    case 'propuesta':
      return { texto: `Se va a poner a prueba «${CONJETURAS[suceso.conjetura].texto}».` };
    case 'ya-propuesta':
      return { texto: `Esa frase ya está puesta, y no se ha probado todavía.` };
    case 'probado':
      return con(
        contarPrueba(suceso),
        ['frase/empezar', 'frase/conservar', 'frase/bastar'][suceso.paso - 1] ?? 'frase',
      );
    case 'nada-que-probar':
      return {
        texto: suceso.hayFrase
          ? 'Los tres pasos ya están dados. Propón otra frase para empezar de nuevo.'
          : 'No hay ninguna frase puesta a prueba.',
      };
  }
}
