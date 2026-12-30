/** Cómo se escribe cada caja y cada cuenta, lo que se dice de cada paso y lo que pone el botón. */
import { darPaso, programaDe } from './maquina.ts';
import type { Caja, Entorno, Estado, Hecho, Valor } from './maquina.ts';
import { escribir, nodoDe } from './programa.ts';
import type { Programa } from './programa.ts';

const SUBINDICES = '₀₁₂₃₄₅₆₇₈₉';
const abajo = (numero: number): string =>
  Array.from(String(numero), (cifra) => SUBINDICES[Number(cifra)] ?? cifra).join('');

/** «a₃»: la tercera caja que se ha creado para el parámetro `a`. */
export const nombreDeCaja = ({ nombre, vez }: Pick<Caja, 'nombre' | 'vez'>): string =>
  `${nombre}${abajo(vez)}`;
export const escribirValor = (valor: Valor): string =>
  typeof valor === 'boolean' ? (valor ? 'sí' : 'no') : String(valor).replace('-', '−');
const enCodigo = (texto: string): string => `\`${texto}\``;

/** «`a₁`, `b₁` y `c₁`», y «e» delante de una i. */
function enLista(cosas: readonly string[]): string {
  const [ultima = '', ...delante] = cosas.toReversed();
  if (delante.length === 0) return ultima;
  return `${delante.toReversed().join(', ')} ${/^`?(?:hi|i|y)/iu.test(ultima) ? 'e' : 'y'} ${ultima}`;
}

/* — La cuenta que se está haciendo ———————————————————————————————————————————————— */

function escribirCon({ cajas }: Estado, programa: Programa, nodo: number, entorno: Entorno): string {
  return escribir(programa, nodo, (variable) => {
    const suya = cajas.find(({ id }) => id === entorno[variable]);
    return suya === undefined ? variable : nombreDeCaja(suya);
  });
}

/** La cuenta pendiente de una caja, con las cajas de las que depende. */
export function cuentaDeCaja(estado: Estado, { nodo, entorno }: Caja): string {
  const programa = programaDe(estado.programa);
  return programa === null || nodo === null ? '' : escribirCon(estado, programa, nodo, entorno);
}

/** Lo que se está calculando, hasta la caja en la que se guardará. Lo ya calculado se pone con su valor. */
export function laCuenta(estado: Estado): string {
  const programa = programaDe(estado.programa);
  if (programa === null) return '';
  const { foco, pila } = estado;
  let texto =
    foco.tipo === 'valor'
      ? escribirValor(foco.valor)
      : escribirCon(estado, programa, foco.nodo, foco.entorno);
  for (const marco of pila.toReversed()) {
    if (marco.tipo === 'guardar') return texto;
    const nodo = nodoDe(programa, marco.nodo);
    const resto = (otro: number): string =>
      'entorno' in marco ? escribirCon(estado, programa, otro, marco.entorno) : '';
    if (marco.tipo === 'segundo' && nodo.clase === 'cuenta')
      texto = `${texto} ${nodo.signo} ${resto(nodo.otro)}`;
    else if (marco.tipo === 'operar' && nodo.clase === 'cuenta')
      texto = `${escribirValor(marco.uno)} ${nodo.signo} ${texto}`;
    else if (marco.tipo === 'elegir' && nodo.clase === 'si')
      texto = `si ${texto} entonces ${resto(nodo.entonces)} si no ${resto(nodo.siNo)}`;
    else if (marco.tipo === 'argumentos' && nodo.clase === 'llamada') {
      const toca = marco.hechos.findIndex(
        (hecho, lugar) =>
          hecho === null && nodoDe(programa, nodo.argumentos[lugar]?.nodo ?? 0).clase !== 'numero',
      );
      const escritos = nodo.argumentos.map(({ nodo: suyo }, lugar) => {
        const hecho = marco.hechos[lugar] ?? null;
        if (hecho !== null) return escribirValor(hecho);
        return lugar === toca ? texto : resto(suyo);
      });
      texto = `${nodo.funcion}(${escritos.join(', ')})`;
    }
  }
  return texto;
}

/* — Lo que ha pasado ————————————————————————————————————————————————————————— */

type Nombra = (id: number) => string;

/** Los que la función no mira. Sus cajas se quedan sin nadie que las nombre. */
function contarLosQueSobran(sinUso: readonly string[]): string {
  if (sinUso.length === 0) return '';
  const cuales = enLista(sinUso.map(enCodigo));
  return sinUso.length === 1
    ? ` ${cuales} no la usa nadie, así que su caja se tira.`
    : ` ${cuales} no las usa nadie, así que sus cajas se tiran.`;
}

function contarLaLlamada(
  despues: Estado,
  { funcion, cajas, sinUso }: Extract<Hecho, { tipo: 'llama' }>,
  nombra: Nombra,
): string {
  const llama = `Llama a ${enCodigo(funcion)}`;
  const sobran = contarLosQueSobran(sinUso);
  const suyas = cajas.flatMap((id) => {
    const caja = despues.cajas.find((una) => una.id === id);
    return caja === undefined ? [] : [{ nombre: nombra(id), pendiente: caja.valor === null }];
  });
  const pendientes = suyas.flatMap(({ nombre, pendiente }) => (pendiente ? [nombre] : []));
  const calculadas = suyas.flatMap(({ nombre, pendiente }) => (pendiente ? [] : [nombre]));
  const crear = (unas: readonly string[], como: string): string =>
    `${unas.length === 1 ? 'La caja' : 'Las cajas'} ${enLista(unas)} se ${unas.length === 1 ? 'crea' : 'crean'} con ${como}`;
  const [sinHacer, conValor] = ['la cuenta sin hacer', 'su valor'];
  if (pendientes.length > 0 && calculadas.length > 0)
    return `${llama}. ${crear(pendientes, sinHacer)}, y ${enLista(calculadas)} con ${conValor}.${sobran}`;
  if (suyas.length > 0)
    return `${llama}. ${pendientes.length > 0 ? crear(pendientes, sinHacer) : crear(calculadas, conValor)}.${sobran}`;
  const parametros = programaDe(despues.programa)?.funciones.find(
    ({ nombre }) => nombre === funcion,
  )?.parametros;
  const usados = (parametros?.length ?? 0) - sinUso.length;
  if (usados === 0) return `${llama}.${sobran}`;
  return `${llama} con ${usados === 1 ? 'una caja que ya existía' : 'cajas que ya existían'}.${sobran}`;
}

/** Para qué se quería lo que se acaba de calcular. */
function paraQue(despues: Estado, detras: readonly Hecho[], nombra: Nombra): string {
  const guardadas = detras.flatMap((hecho) => (hecho.tipo === 'guarda' ? [nombra(hecho.caja)] : []));
  if (guardadas.length > 0)
    return `, que se guarda en ${guardadas.length === 1 ? (guardadas[0] ?? '') : guardadas.map((una) => una).join(' y en ')}`;
  const elige = detras.find((hecho) => hecho.tipo === 'elige');
  if (elige !== undefined) return `, así que sigue por el \`${elige.cumple ? 'entonces' : 'si no'}\``;
  const programa = programaDe(despues.programa);
  const marco = despues.foco.tipo === 'valor' ? despues.pila.at(-1) : undefined;
  if (marco?.tipo !== 'argumentos' || programa === null) return '';
  const llamada = nodoDe(programa, marco.nodo);
  return llamada.clase === 'llamada'
    ? `, porque hay que tenerlo antes de llamar a ${enCodigo(llamada.funcion)}`
    : '';
}

export function contar(antes: Estado, hechos: readonly Hecho[], despues: Estado): string {
  const nombra: Nombra = (id) => {
    const suya = [...despues.cajas, ...antes.cajas].find((caja) => caja.id === id);
    return suya === undefined ? 'una caja' : enCodigo(nombreDeCaja(suya));
  };
  const frases: string[] = [];
  for (const [lugar, hecho] of hechos.entries()) {
    const detras = hechos.slice(lugar + 1);
    switch (hecho.tipo) {
      case 'hace-falta':
        frases.push(`Hace falta ${nombra(hecho.caja)}.`);
        break;
      case 'opera': {
        const cuenta = `${escribirValor(hecho.uno)} ${hecho.signo} ${escribirValor(hecho.otro)}`;
        const noSeGuarda = antes.estrategia === 'nombre' && hechos.some(({ tipo }) => tipo === 'hace-falta');
        const uso = paraQue(despues, detras, nombra);
        frases.push(
          `Calcula ${enCodigo(cuenta)} y da ${escribirValor(hecho.da)}${uso === '' && noSeGuarda ? ', que no se guarda' : uso}.`,
        );
        if (detras.some(({ tipo }) => tipo === 'acaba')) frases.push('Es el resultado.');
        return frases.join(' ');
      }
      case 'elige':
        frases.push(`Sigue por el \`${hecho.cumple ? 'entonces' : 'si no'}\`.`);
        break;
      case 'llama':
        frases.push(contarLaLlamada(despues, hecho, nombra));
        break;
      case 'falla':
        frases.push(`Se para con un error: ${hecho.porQue}.`);
        break;
      case 'acaba':
        if (despues.foco.tipo === 'valor')
          frases.push(`El resultado es ${escribirValor(despues.foco.valor)}.`);
        break;
      case 'guarda':
        break;
    }
  }
  return frases.join(' ');
}

export function loQueToca(estado: Estado): string {
  for (const hecho of darPaso(estado).hechos) {
    if (hecho.tipo === 'llama') return `Llamar a ${enCodigo(hecho.funcion)}`;
    if (hecho.tipo === 'opera')
      return `Calcular ${enCodigo(`${escribirValor(hecho.uno)} ${hecho.signo} ${escribirValor(hecho.otro)}`)}`;
  }
  return 'Seguir';
}
