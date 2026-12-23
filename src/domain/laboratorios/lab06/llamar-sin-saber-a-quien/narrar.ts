/** Lo que se cuenta de cada suceso, para quien no está mirando el dibujo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { enumerar } from '../comun/frases.ts';
import { a, de, enFrase } from './nombres.ts';
import type { Dato, Suceso } from './sucesos.ts';

type Lee = Extract<Suceso, { tipo: 'lee' }>;
type Salta = Extract<Suceso, { tipo: 'salta' }>;
type Calcula = Extract<Suceso, { tipo: 'calcula' }>;
type NoEsEsa = Extract<Suceso, { tipo: 'no-es-esa' }>;

const NADIE = { registro: 'rip', valor: '0x0', palabra: null, leido: '0', lleva: null } satisfies Dato;
const lleva = ({ lleva: nombre }: Dato): string => nombre ?? 'un sitio sin nombre';
const registroDe = ({ registro }: Dato): string => `\`${registro ?? NADIE.registro}\``;
/** «Hueco 5, `area`» → «hueco 5». */
const nombreDelHueco = ({ palabra }: Dato): string => (palabra ?? 'hueco').toLowerCase().replace(/,.*$/u, '');

function narrarLectura({ en, idea, numero, datos }: Lee): string {
  const [primero = NADIE, segundo = NADIE, tercero = NADIE] = datos;
  switch (idea) {
    case 'elemento':
      return `En ${en}, el elemento ${numero} de la lista es una dirección: ${registroDe(primero)} recibe \`${primero.valor}\`, la ${de(lleva(primero))}.`;
    case 'elemento-comprimido':
      return `En ${en}, el elemento ${numero} de la lista son cuatro bytes, \`${primero.leido}\`. Multiplicados por ocho dan \`${primero.valor}\`, la dirección ${de(lleva(primero))}.`;
    case 'elemento-doble':
      return `En ${en}, el elemento ${numero} de la lista son dos direcciones y se leen a la vez: ${registroDe(primero)} recibe la ${de(lleva(primero))} y ${registroDe(segundo)}, la ${de(lleva(segundo))}.`;
    case 'tabla':
      return `En ${en}, en esa dirección hay otra dirección: ${registroDe(primero)} recibe \`${primero.valor}\`, que cae en ${enFrase(lleva(primero))}.`;
    case 'clase':
      return `En ${en}, la cabecera del objeto guarda su clase en cuatro bytes, \`${primero.leido}\`. Se les suma una dirección fija y ${registroDe(primero)} recibe la ${de(lleva(primero))}.`;
    case 'clase-e-interfaz':
      return `En ${en}, el reparto lee tres cosas a la vez: cuál es la interfaz de la llamada, cuál declara el método y de qué clase es el objeto. Es ${enFrase(lleva(tercero))}.`;
    case 'funcion':
      return `En ${en}, en esa tabla está la dirección ${de(lleva(primero))}: \`${primero.valor}\`.`;
    case 'funcion-del-objeto':
      return `En ${en}, el propio objeto guarda la dirección de la función: es ${lleva(primero)}, en \`${primero.valor}\`.`;
    case 'metodo':
      return `En ${en}, el ${nombreDelHueco(primero)} de la tabla de la clase lleva a la ficha ${de(lleva(primero))}, en \`${primero.valor}\`. El código está en otro sitio.`;
    case 'entrada':
      return `En ${en}, la ficha del método dice por dónde se entra a su código compilado: \`${primero.valor}\`.`;
    case 'largo':
      return `En ${en}, la tabla de interfaces va detrás de la de métodos. Para saltarse esta hay que saber cuántos huecos tiene: ${primero.leido}.`;
    case 'pareja':
      return `En ${en}, la primera pareja de la tabla de interfaces es la ${de(lleva(primero))}, la que se buscaba. Sus métodos empiezan a ${segundo.leido} bytes del principio de la clase.`;
    case 'invocador':
      return `En ${en}, el elemento ${numero} lleva dentro la dirección a la que va la llamada: la ${de(lleva(segundo))}. La otra dirección, la ${de(lleva(primero))}, solo se compara con cero, por si la \`std::function\` estuviera vacía.`;
    case 'fuera':
      return `En ${en}, la figura no cabía en el elemento. Ahí está su dirección: ${registroDe(primero)} recibe \`${primero.valor}\`, la ${de(lleva(primero))}.`;
    case 'metodo-de-interfaz':
      return `En ${en}, ahí está por fin la ficha ${de(lleva(primero))}.`;
  }
}

function narrarCalculo({ en, funcion, enElBucle, campos, area, suma }: Calcula): string {
  const [equivocado] = campos.flatMap(({ enSuLugar, ...campo }) =>
    enSuLugar === null ? [] : [{ ...campo, enSuLugar }],
  );
  if (equivocado !== undefined) {
    return `En ${en}, ${funcion} busca el campo \`${equivocado.nombre}\` y encuentra otra cosa: «${equivocado.enSuLugar}», que leído como un \`double\` vale ${escribirNumero(equivocado.valor)}. El área sale ${escribirNumero(area)}, y nadie avisa.`;
  }
  const leidos = enumerar(campos.map(({ nombre, valor }) => `\`${nombre}\` (${escribirNumero(valor)})`));
  const total = `La suma va por ${escribirNumero(suma)}.`;
  return enElBucle
    ? `En ${en}, el cuerpo de \`area\` está copiado dentro de ${funcion}: lee ${leidos} y le sale un área de ${escribirNumero(area)}. ${total}`
    : `En ${en}, ${funcion} lee ${leidos} y devuelve ${escribirNumero(area)}. ${total}`;
}

function narrarSalto({ en, funcion, papel, deja }: Salta): string {
  switch (papel) {
    case 'ajuste':
      return `En ${en}, el procesador salta ${a(funcion)}, un trozo de código que solo corrige la dirección del objeto.`;
    case 'reparto': {
      const antes = deja.map(
        ({ registro, lleva: que }) => `deja en \`${registro}\` dónde está ${enFrase(que)} y `,
      );
      return `En ${en}, el bucle ${antes.join('')}salta ${a(funcion)}, un trozo de código de la JVM. Es quien hace las lecturas que vienen ahora.`;
    }
    case 'bucle':
    case 'funcion':
    case null:
      return `En ${en}, el procesador salta a ${funcion}.`;
  }
}

function narrarNegativa({ en, tocada, registros, falta }: NoEsEsa): string {
  const intento = `En ${en} no toca «${tocada}» ahora.`;
  switch (falta) {
    case 'nada':
      return `${en} ya ha acabado esta llamada. Avanza las demás para empezar otra.`;
    case 'saltar':
      return `${intento} Ya se sabe la dirección de la función: queda saltar a ella.`;
    case 'restar':
      return `${intento} Primero hay que corregir la dirección del objeto y seguir a la función de verdad.`;
    case 'calcular':
      return `${intento} La función ya está en marcha y solo necesita los campos de su objeto.`;
    case 'leer':
      if (registros.length === 0) {
        return `${intento} Los registros están vacíos, y lo único que se conoce es dónde está la lista.`;
      }
      return `${intento} Desde los registros solo se llega ${enumerar(registros.map(({ registro, lleva: donde }) => `${a(donde)} (\`${registro}\`)`))}.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'lee':
      return { texto: narrarLectura(suceso), piezas: suceso.piezas };
    case 'salta':
      return { texto: narrarSalto(suceso), piezas: suceso.piezas };
    case 'resta':
      return {
        texto: `En ${suceso.en}, el ajuste resta ${suceso.cuanto} a \`rdi\`, que pasa a valer \`${suceso.valor}\`, el principio del objeto. Después sigue en ${suceso.funcion}.`,
        piezas: suceso.piezas,
      };
    case 'calcula':
      return { texto: narrarCalculo(suceso), piezas: suceso.piezas };
    case 'espera':
      return { texto: `${suceso.en} ya ha acabado esta llamada y espera a los demás.` };
    case 'no-es-esa':
      return { texto: narrarNegativa(suceso) };
    case 'no-existe':
      return { texto: 'Esa pieza no está en esta escena.' };
    case 'acabado':
      return { texto: 'Todas las áreas están sumadas. No queda ninguna llamada.' };
  }
}
