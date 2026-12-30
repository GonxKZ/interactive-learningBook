/**
 * Lo que se mira cuando ya se ha elegido. Que una función sea la que toca no quiere decir que se pueda usar:
 * puede estar borrada, o recibir por valor un objeto que no se deja copiar. Nada de eso cuenta al elegir, así
 * que el compilador no prueba con otra ([dcl.fct.def.delete] ¶2, [expr.call] ¶6).
 */
import type { Expresion } from './arbol.ts';
import { exigirQueLlegue } from './categorias.ts';
import type { Conocido } from './clases.ts';
import { esClase, esNulo } from './conversiones.ts';
import type { Operando } from './conversiones.ts';
import type { Argumento, Deduccion } from './deduccion.ts';
import { desglosar } from './huecos.ts';
import type { Taller } from './taller.ts';
import { cvDe, escribirTipo, sinCv } from './tipos.ts';
import type { Nombrado, Tipo } from './tipos.ts';

export interface Impide {
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
}

const no = (mensaje: string, regla: string | null): Impide => ({ clase: 'error', mensaje, regla });
const noSeSabe = (mensaje: string): Impide => ({ clase: 'limite', mensaje, regla: null });

/** Por qué no se puede usar la función elegida con esos argumentos, o `null` si se puede. */
export function loQueImpide(
  { molde, tipo }: Pick<Deduccion, 'molde' | 'tipo'>,
  argumentos: readonly Argumento[],
  taller: Taller,
): Impide | null {
  if (molde.impedimento !== null) return no(molde.impedimento.mensaje, molde.impedimento.regla);
  const esVariable = molde.origen === 'variable';
  for (const [posicion, dado] of argumentos.entries()) {
    // Lo que cae en los `...` también se copia.
    const hacia = tipo?.parametros[posicion]?.tipo ?? dado.operando?.tipo;
    const suyo = hacia === undefined ? null : alLlegar(dado, hacia, taller, esVariable);
    if (suyo !== null) return suyo;
  }
  const devuelve = tipo?.devuelve ?? null;
  return devuelve === null ? null : noPuedeHaber(devuelve, taller, 'devuelve');
}

/** Lo que pasa al dar un argumento a un parámetro, o un valor a una variable nueva. */
export function alLlegar(
  { operando, lista, nodo }: Pick<Argumento, 'operando' | 'lista' | 'nodo'>,
  hacia: Tipo,
  taller: Taller,
  esVariable: boolean,
): Impide | null {
  if (lista !== null) {
    const elemento = elementoDe(hacia, taller);
    if (elemento === null) return null;
    for (const uno of lista) {
      const suyo = alLlegar(uno, elemento, taller, true);
      if (suyo !== null) return suyo;
    }
    return null;
  }
  if (operando === null) return null;
  const sinTexto = deUnPunteroNulo(operando, hacia);
  if (sinTexto !== null) return sinTexto;
  const imposible = noPuedeHaber(hacia, taller, esVariable ? 'variable' : 'parametro');
  if (imposible !== null) return imposible;
  const deBits = typeof operando.bits === 'number';
  // De una clase que no está escrita aquí no se sabe cómo se construye.
  const seConoce =
    esClase(hacia) && desglosar(escribirTipo(hacia)) === null && taller.claseDe(hacia) !== undefined;
  if (!deBits && !esClase(hacia)) return null;
  const { nodos } = taller.analisis;
  const donde = nodos[nodo];
  if (donde?.regla !== 'expresion') return null;
  const suyo = alCopiar(operando, hacia, taller);
  return suyo !== null || !(deBits || seConoce) ? suyo : segunSuClase(operando, hacia, donde, taller);
}

const TEXTOS = new Set(['std::string', 'std::string_view']);

/**
 * Al elegir cuenta como cualquier otro constructor, y por eso no se busca otra función. Lo tienen borrado los dos
 * desde C++23 ([basic.string.general], [string.view.template.general]).
 */
function deUnPunteroNulo({ tipo, nulo }: Operando, hacia: Tipo): Impide | null {
  const texto = escribirTipo(sinCv(hacia.clase === 'referencia' ? hacia.a : hacia));
  return (nulo || esNulo(tipo)) && TEXTOS.has(texto)
    ? no(
        `Un \`${texto}\` no se puede hacer con un puntero nulo. Hasta C++20 compilaba y fallaba al ejecutarse, y desde C++23 hay para ese caso un constructor borrado, así que la línea no compila.`,
        '[dcl.fct.def.delete] ¶2',
      )
    : null;
}

/** De qué son los elementos que recibe una lista entre llaves. */
function elementoDe(hacia: Tipo, taller: Taller): Tipo | null {
  const directo = hacia.clase === 'referencia' ? hacia.a : hacia;
  if (directo.clase === 'array') return directo.de;
  const partes = directo.clase === 'nombrado' ? desglosar(directo.nombre) : null;
  if (partes?.plantilla !== 'std::initializer_list') return null;
  const suyo = taller.leerArgumento(partes.argumentos[0] ?? '');
  return suyo?.clase === 'tipo' ? suyo.tipo : null;
}

const segunSuClase = (
  operando: Operando,
  hacia: Tipo,
  donde: Expresion,
  { analisis, significado }: Taller,
): Impide | null => exigirQueLlegue(operando, hacia, donde, analisis, significado);

type Sitio = 'variable' | 'parametro' | 'devuelve';
const NO_HAY: Readonly<Record<Sitio, readonly [string, string]>> = {
  variable: ['No puede haber una variable de ese tipo.', '[basic.def] ¶5'],
  parametro: ['No se puede llamar a una función que la recibe por valor.', '[expr.call] ¶6'],
  devuelve: ['No se puede llamar a una función que la devuelve por valor.', '[basic.lval] ¶9'],
};

/** Un objeto de una clase sin definir, o a la que le falta el cuerpo de alguna función. */
function noPuedeHaber(tipo: Tipo, taller: Taller, sitio: Sitio): Impide | null {
  if (tipo.clase !== 'nombrado' || !esClase(tipo) || esNulo(tipo) || tipo.nombre.startsWith('std::'))
    return null;
  const nombre = `\`${escribirTipo(sinCv(tipo))}\``;
  const [frase, regla] = NO_HAY[sitio];
  const clase = taller.claseDe(tipo);
  if (clase === undefined) return no(`${nombre} está declarada y no definida. ${frase}`, regla);
  if (clase.abstracta) return no(`${nombre} es abstracta: tiene una función con \`= 0\`. ${frase}`, regla);
  // La función con `= 0` puede estar en la clase de la que hereda.
  return sitio === 'devuelve' && clase.bases.length > 0
    ? noSeSabe(`${nombre} hereda de otra clase, y la herencia no se sigue en esta mesa.`)
    : null;
}

const SIN_COPIA = new Set(['std::unique_ptr', 'std::thread', 'std::mutex', 'std::atomic']);
const SIN_MOVIMIENTO = new Set(['std::mutex', 'std::atomic']);

/** Copiar algo que sale de una plantilla. De la clase que se escribe entera ya se ocupan las categorías. */
function alCopiar({ tipo, categoria }: Operando, hacia: Tipo, taller: Taller): Impide | null {
  // Un prvalue no se copia: es la receta con la que se construye el objeto nuevo ([dcl.init.general] ¶16.6.1).
  if (categoria === 'prvalue' || tipo.clase !== 'nombrado' || hacia.clase !== 'nombrado') return null;
  if (tipo.nombre !== hacia.nombre) return null;
  const nombre = `\`${escribirTipo(sinCv(tipo))}\``;
  if (cvDe(tipo).includes('volatile'))
    return noSeSabe(`Esta mesa no sabe si un ${nombre} se puede copiar cuando es \`volatile\`.`);
  const plantilla = desglosar(tipo.nombre)?.plantilla ?? tipo.nombre;
  const seMueve = categoria === 'xvalue' && !cvDe(tipo).includes('const');
  if (SIN_COPIA.has(plantilla)) {
    if (!SIN_MOVIMIENTO.has(plantilla))
      return seMueve
        ? null
        : no(`Un ${nombre} no se puede copiar. Solo se puede mover, con \`std::move\`.`, null);
    return no(`Un ${nombre} no se puede copiar ni mover.`, null);
  }
  return deConfianza(tipo, taller)
    ? null
    : noSeSabe(`Esta mesa no sabe si un ${nombre} se puede copiar: depende de lo que lleva dentro.`);
}

/** ¿Se puede copiar sin mirar nada más? Lo que no es una clase, sí. De una plantilla se miran sus argumentos. */
function deConfianza(tipo: Nombrado, taller: Taller): boolean {
  const partes = desglosar(tipo.nombre);
  if (partes === null) return true;
  if (!tipo.nombre.startsWith('std::')) {
    const clase = taller.claseDe(tipo);
    const rara =
      clase === undefined ||
      clase.conCopiaPropia ||
      clase.bases.length > 0 ||
      clase.alMorir !== null ||
      clase.constructores.some((uno) => copiaAlgoRaro(uno, partes.plantilla)) ||
      // Escribir cómo se asigna moviendo también borra la copia ([class.copy.ctor] ¶6).
      (clase.miembros.get('operator=') ?? []).some(({ enPlantilla }) => enPlantilla) ||
      clase.datos.some(({ conocido }) => conocido.tipo.clase === 'nombrado' && esClase(conocido.tipo));
    if (rara) return false;
  }
  return partes.argumentos.every((texto) => {
    const suyo = taller.leerArgumento(texto);
    if (suyo?.clase !== 'tipo') return suyo !== null;
    const { tipo: dentro } = suyo;
    if (dentro.clase !== 'nombrado' || !esClase(dentro)) return true;
    const plantilla = desglosar(dentro.nombre)?.plantilla ?? dentro.nombre;
    if (SIN_COPIA.has(plantilla)) return false;
    if (dentro.nombre.startsWith('std::') || desglosar(dentro.nombre) !== null)
      return deConfianza(dentro, taller);
    const clase = taller.claseDe(dentro);
    return (
      clase !== undefined && !clase.conCopiaPropia && clase.bases.length === 0 && clase.datos.every(esSimple)
    );
  });
}

/** Un constructor que recibe otro objeto igual y no es el de siempre, `Caja(const Caja &)`, a la vista de todos. */
function copiaAlgoRaro(
  { tipo, enPlantilla, publico, borrada, explicito }: Conocido,
  plantilla: string,
): boolean {
  // Los que pone el compilador son los de siempre, y no cuentan como escritos en la plantilla.
  if (!enPlantilla) return false;
  const recibe = tipo.clase === 'funcion' ? tipo.parametros[0]?.tipo : undefined;
  const otro = recibe?.clase === 'referencia' ? recibe.a : recibe;
  if (otro?.clase !== 'nombrado' || (desglosar(otro.nombre)?.plantilla ?? otro.nombre) !== plantilla)
    return false;
  const deSiempre =
    recibe?.clase === 'referencia' && recibe.valor === 'lvalue' && cvDe(otro).join() === 'const';
  return !deSiempre || !publico || borrada !== null || explicito;
}

const esSimple = ({ conocido: { tipo } }: { readonly conocido: { readonly tipo: Tipo } }): boolean =>
  tipo.clase !== 'nombrado' || !esClase(tipo);
