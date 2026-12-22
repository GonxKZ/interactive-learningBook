/** Lo que se cuenta de cada suceso, para quien no está mirando el dibujo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { enumerar } from '../comun/frases.ts';
import { citar, mensajeDe } from './mensajes.ts';
import {
  elTipo,
  LO_QUE_PIDE,
  losArgumentos,
  losDos,
  NOMBRES,
  quienEjecuta,
  restricciones,
  usadas,
} from './nombres.ts';
import { DE_CADA_TIPO, REGLAS, sinPedir, textosQueSenala } from './reglas.ts';
import type { Suceso } from './sucesos.ts';
import { pedidas } from './tipos.ts';
import type { Peticion } from './tipos.ts';

type De<Tipo extends Suceso['tipo']> = Extract<Suceso, { tipo: Tipo }>;

function narrarEscrita(pide: Peticion): string {
  const que =
    'La función ya está escrita en los seis lenguajes. Devuelve el mayor de los dos y, si empatan, lo muestra.';
  if (pide === 'nada') return `${que} En ninguno dice qué le hace falta a \`T\`.`;
  const callado = sinPedir(pide);
  const calla =
    callado.length === 0
      ? ', sin callarse ninguna de las dos cosas'
      : `, y se calla que también lo ${callado[0] === 'mostrar' ? 'muestra' : 'compara'}`;
  return `${que} Pide ${LO_QUE_PIDE[pide]}${calla}. Python y la plantilla sin restricciones no piden nada.`;
}

function narrarCompilada({ lenguaje, configuracion: { pide } }: De<'compila' | 'usa'>): string {
  const { compilador, funcion } = NOMBRES[lenguaje];
  switch (REGLAS[lenguaje].alCompilarla) {
    case 'la-compara-con-lo-pedido':
      return `${compilador} repasa ${funcion}. Todo lo que hace con \`T\` está pedido, así que la acepta sin saber quién la va a usar.`;
    case 'solo-la-sintaxis':
      return 'Python traduce la función a bytecode. Solo mira que esté bien escrita.';
    case 'deja-lo-de-t': {
      const callado = lenguaje === 'conceptos' && pide !== 'nada' ? sinPedir(pide) : [];
      const deja = `${compilador} lee ${funcion}. Deja ${usadas(lenguaje, ['comparar', 'mostrar'])} para cuando alguien la use, porque dependen de lo que sea \`T\`.`;
      return callado.length === 0
        ? deja
        : `${deja} No avisa de que ${usadas(lenguaje, callado)} se usa sin pedirlo.`;
    }
  }
}

function narrarUsada({ lenguaje, configuracion: { pide, tipo } }: De<'compila' | 'usa'>): string {
  const { compilador } = NOMBRES[lenguaje];
  const { alUsarla, compilaLaCopia } = REGLAS[lenguaje];
  const copia = `${compilador} hace una copia de la función con ${elTipo(tipo)} en el sitio de \`T\`, la compila y no echa nada en falta.`;
  if (alUsarla === 'nada') {
    return compilaLaCopia ? copia : `Python no mira con qué se usa la función hasta que la ejecuta.`;
  }
  const pedido = pedidas(pide);
  if (pedido.length === 0) {
    return compilaLaCopia
      ? copia
      : `${compilador} no tiene nada que mirar en la llamada, porque la función no pide nada a \`T\`.`;
  }
  if (compilaLaCopia) return `${elTipo(tipo)} cumple ${restricciones(lenguaje, pedido)}. ${copia}`;
  return alUsarla === 'declararlo'
    ? `${compilador} busca dónde declara ${elTipo(tipo)} que cumple ${restricciones(lenguaje, pedido)}. Lo encuentra, y no vuelve a repasar la función.`
    : `${compilador} mira si ${elTipo(tipo)} tiene ${usadas(lenguaje, pedido)}. ${pedido.length === 1 ? 'Lo' : 'Los'} tiene, y le basta: nadie ha tenido que declararlo.`;
}

function narrarEjecutada({ lenguaje, configuracion, salida, yaSeQuejo }: De<'ejecuta'>): string {
  const { funcion, compilador } = NOMBRES[lenguaje];
  const [primero = 0] = salida;
  const seEjecuta = yaSeQuejo
    ? `${quienEjecuta(lenguaje)} quita los tipos y ejecuta ${funcion}, sin saber que ${compilador} se ha quejado.`
    : `Se ejecuta ${funcion}.`;
  const escribe = configuracion.empatan
    ? `${seEjecuta} Empatan: la función muestra un ${primero}, y el programa escribe el resultado, otro ${primero}.`
    : `${seEjecuta} Sale un ${primero}.`;
  const falta = !DE_CADA_TIPO[configuracion.tipo].tiene.includes('mostrar');
  return falta
    ? `${escribe} A ${elTipo(configuracion.tipo)} le falta ${usadas(lenguaje, ['mostrar'])}, pero no han empatado y esa línea no se ha ejecutado.`
    : escribe;
}

/** Un programa en marcha se ha parado en una línea. */
function narrarParada({ lenguaje, configuracion, queja, yaSeQuejo }: De<'se-queja'>, donde: string): string {
  const { compilador } = NOMBRES[lenguaje];
  const { tipo } = configuracion;
  const [falta] = queja.falta;
  const usa = usadas(lenguaje, [falta]);
  const llega = `${falta === 'mostrar' ? 'Han empatado, y ' : ''}${quienEjecuta(lenguaje)} llega a ${donde}`;
  const pasa =
    usa === '`>`' ? ` y no sabe comparar ${losDos(tipo)}.` : `. ${elTipo(tipo)} no tiene ningún ${usa}.`;
  return `${llega}${pasa}${yaSeQuejo ? ` ${compilador} ya había avisado.` : ''}`;
}

/** Lo que hay que saber además del error: a quién señala y por qué. */
function narrarMotivo(suceso: De<'se-queja'>): string {
  const { lenguaje, configuracion, queja } = suceso;
  const { compilador, funcion } = NOMBRES[lenguaje];
  const { pide, tipo, empatan } = configuracion;
  const falta = usadas(lenguaje, queja.falta);
  const donde = enumerar(textosQueSenala(lenguaje, configuracion, queja).map((una) => `\`${una}\``));
  if (queja.momento === 'compilar') {
    return `${compilador} no acepta ${funcion}: usa ${falta} sin haberlo pedido. Señala ${donde}, y todavía no la ha usado nadie.`;
  }
  if (queja.momento === 'ejecutar') return narrarParada(suceso, donde);
  if (queja.donde === 'llamada') {
    const { tiene } = DE_CADA_TIPO[tipo];
    const sinDeclarar = queja.falta.every((una) => tiene.includes(una));
    const porque =
      REGLAS[lenguaje].alUsarla === 'tenerlo'
        ? `${elTipo(tipo)} no tiene ${falta}, y la función lo pide`
        : sinDeclarar
          ? `${elTipo(tipo)} tiene ${falta}, pero en ningún sitio pone que sea ${restricciones(lenguaje, queja.falta)}`
          : `${elTipo(tipo)} no es ${restricciones(lenguaje, queja.falta)}`;
    return `${porque}. ${compilador} no entra en la función: señala la línea que la usa, ${donde}.`;
  }
  const partes = [
    `${compilador} hace una copia de la función con ${elTipo(tipo)} en el sitio de \`T\` y al compilarla no encuentra ${falta}. Señala ${donde}, dentro de la función.`,
  ];
  if (REGLAS[lenguaje].alUsarla !== 'nada' && pide !== 'nada') {
    partes.push(
      `${elTipo(tipo)} cumplía ${restricciones(lenguaje, pedidas(pide))}, que era todo lo que se pedía.`,
    );
  }
  if (!empatan && !queja.falta.includes('comparar')) {
    partes.push('Estos dos no empatan y esa línea no se ejecutaría, pero tiene que compilar igual.');
  }
  return partes.join(' ');
}

function narrarQueja(suceso: De<'se-queja'>): string {
  const { lenguaje, configuracion, queja, yaSeQuejo } = suceso;
  const sigue = REGLAS[lenguaje].seEjecutaIgual && queja.momento !== 'ejecutar' && !yaSeQuejo;
  const partes = [
    narrarMotivo(suceso),
    `Dice ${citar(mensajeDe(lenguaje, configuracion, queja))}.`,
    ...(sigue ? ['Aun así, el programa se puede ejecutar.'] : []),
  ];
  return partes.join(' ');
}

function contar(suceso: Exclude<Suceso, { tipo: 'igual' | 'acabado' }>): string {
  switch (suceso.tipo) {
    case 'escribe':
      return narrarEscrita(suceso.pide);
    case 'compila':
      return narrarCompilada(suceso);
    case 'usa':
      return narrarUsada(suceso);
    case 'ejecuta':
      return narrarEjecutada(suceso);
    case 'se-queja':
      return narrarQueja(suceso);
    case 'pide':
      return `Ahora la función pide ${LO_QUE_PIDE[suceso.pide]}. Es otra función, y hay que volver a empezar.`;
    case 'cambia-el-uso':
      return `Ahora se usa con ${losArgumentos({ tipo: suceso.con, empatan: suceso.empatan })}. La función es la misma, y quien la haya rechazado al compilarla la sigue rechazando.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'igual':
      return { texto: 'Ya estaba así.', piezas: [] };
    case 'acabado':
      return { texto: 'Todos han llegado al final o se han quedado por el camino.', piezas: [] };
    case 'escribe':
    case 'compila':
    case 'usa':
    case 'ejecuta':
    case 'se-queja':
    case 'pide':
    case 'cambia-el-uso':
      return { texto: contar(suceso), piezas: suceso.piezas };
  }
}
