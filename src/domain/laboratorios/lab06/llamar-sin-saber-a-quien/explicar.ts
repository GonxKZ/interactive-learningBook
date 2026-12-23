/** Qué es cada pieza y qué quiere decir lo que vale. */
import { FIGURAS } from '../comun/figuras.ts';
import { enumerar } from '../comun/frases.ts';
import type { Franja } from './maquina.ts';
import { DESTINO } from './tipos.ts';
import type { Bloque, Funcion, Modo, Palabra } from './tipos.ts';

export function explicarFranja(modo: Modo): string {
  switch (modo.lenguaje) {
    case 'c':
      return {
        tabla:
          'Cada `struct` lleva la dirección de una tabla con sus funciones. Lo escribe todo el programador, y el compilador no comprueba que la tabla sea la suya.',
        'funcion-en-el-objeto':
          'Cada `struct` lleva dentro las direcciones de sus funciones. Se lee una palabra menos en cada llamada, y el objeto crece con cada función.',
        directa:
          'El programa sabe de qué tipo es cada lista y llama a la función por su nombre. Con eso el compilador puede copiar su cuerpo en el bucle.',
      }[modo.llamada];
    case 'cpp':
      return {
        virtual:
          'El compilador mete en cada objeto un puntero a la tabla de su clase. Se paga por objeto, aunque nadie llame a `area`.',
        final:
          'Nadie puede heredar de una clase `final`, así que el compilador sabe a qué función va la llamada y la copia en el bucle. El objeto sigue llevando su puntero a la tabla.',
        plantilla:
          'Sin funciones virtuales. El compilador escribe un bucle para cada tipo, y las figuras van una detrás de otra en la lista. Lo que se pierde es la elección: quien llame a través de una base irá siempre a la función de la base.',
        function:
          'Cada elemento sabe llamar a su figura y copiarla, y la figura no tiene que heredar de nada. Se paga en la lista: treinta y dos bytes por elemento.',
      }[modo.llamada];
    case 'java':
      return {
        virtual:
          'La cabecera de cada objeto dice de qué clase es, y la clase guarda sus tablas. La cabecera también le sirve al recolector y a los candados.',
        final:
          'La máquina virtual sabe qué método toca y copia su cuerpo en el bucle. La cabecera del objeto sigue ahí.',
      }[modo.llamada];
    case 'rust':
      return {
        dyn: 'La figura no sabe de qué tipo es: lo dice el puntero, que lleva al lado la dirección de la tabla. Se paga por cada puntero.',
        generico:
          'El compilador escribe un bucle para cada tipo, y las figuras van una detrás de otra en la lista, sin punteros.',
      }[modo.llamada];
  }
}

const esId = ({ id }: Palabra): boolean => id.endsWith('/id');
const nombreDeCampo = ({ nombre }: Palabra): string => nombre.replace('Campo ', '');

/** Cómo se cuentan las palabras de un objeto que hacen el mismo papel. */
function contarPalabras(palabras: readonly Palabra[]): string {
  const [primera] = palabras;
  if (primera === undefined) return '';
  const { papel, octetos } = primera;
  if (papel === 'marca' || papel === 'clase') return '12 bytes de cabecera';
  if (papel === 'relleno') return `${octetos.length} de relleno`;
  if (papel === 'puntero-a-tabla') return 'el puntero a su tabla';
  if (papel === 'funcion') {
    return palabras.length === 1
      ? 'la dirección de su función'
      : `las direcciones de sus ${palabras.length} funciones`;
  }
  if (esId(primera)) return 'su `id`';
  return `${palabras.length === 1 ? 'su medida' : 'sus medidas'} ${enumerar(palabras.map(nombreDeCampo))}`;
}

const grupoDe = (palabra: Palabra): string => {
  if (palabra.papel === 'marca' || palabra.papel === 'clase') return 'cabecera';
  return esId(palabra) ? 'id' : palabra.papel;
};

/** Lo que hay en un bloque, en el orden en que está. Lo que añade `malloc` se explica aparte. */
function loQueLleva({ mundo }: Pick<Franja, 'mundo'>, bloque: Bloque): readonly string[] {
  const suyas = mundo.palabras.filter(
    (palabra) => palabra.bloque === bloque.id && palabra.papel !== 'trozo' && palabra.papel !== 'sobrante',
  );
  const grupos = Map.groupBy(suyas, grupoDe);
  const partes = mundo.bloques.filter(({ padre }) => padre === bloque.id);
  return [
    ...partes.map((parte) => ({
      direccion: parte.direccion,
      texto: `la ${parte.nombre.replace(/^Parte (`[^`]+`).*$/u, 'parte $1')} (${enumerar(loQueLleva({ mundo }, parte))})`,
    })),
    ...[...grupos.values()].map((palabras) => ({
      direccion: Math.min(...palabras.map(({ direccion }) => direccion)),
      texto: contarPalabras(palabras),
    })),
  ]
    .toSorted((uno, otro) => uno.direccion - otro.direccion)
    .map(({ texto }) => texto);
}

function explicarObjeto(franja: Franja, bloque: Bloque): string {
  const { modo, mundo } = franja;
  const figura = bloque.figura ?? 'circulo';
  const { clase } = FIGURAS[figura];
  const lleva = enumerar(loQueLleva(franja, bloque));
  switch (modo.lenguaje) {
    case 'c':
      return `Un \`struct ${figura}\`: ${lleva}.`;
    case 'cpp': {
      if (modo.llamada === 'plantilla' || modo.llamada === 'function') {
        return `Un \`${clase}\` sin funciones virtuales: ${lleva}. Nada más.`;
      }
      const partido = mundo.bloques.some(({ padre }) => padre === bloque.id);
      return `Un objeto \`${clase}\`: ${lleva}. ${partido ? 'Los dos punteros los' : 'El puntero lo'} añade el compilador.`;
    }
    case 'java':
      return `Un objeto \`${clase}\`: ${lleva}.`;
    case 'rust':
      return `Un \`${clase}\`: ${lleva}. No hay nada en él que diga de qué tipo es.`;
  }
}

function explicarLista({ modo }: Franja, { figura }: Bloque): string {
  if (figura !== null) {
    const { clase } = FIGURAS[figura];
    return modo.llamada === 'plantilla' || modo.llamada === 'generico'
      ? `Una lista en la que solo hay \`${clase}\`, uno detrás de otro.`
      : `Una lista de direcciones que solo lleva a \`${clase}\`. Por eso no hay que preguntar nada.`;
  }
  switch (modo.lenguaje) {
    case 'java':
      return 'Un objeto más, con su cabecera y su longitud, y después una referencia de cuatro bytes por figura.';
    case 'rust':
      return 'Dos palabras por figura: dónde está y qué tabla le corresponde.';
    case 'cpp':
      if (modo.llamada === 'function')
        return 'Una `std::function` detrás de otra, de treinta y dos bytes cada una.';
      return 'Una dirección por figura. La lista no dice de qué tipo es cada una.';
    case 'c':
      return 'Una dirección por figura. La lista no dice de qué tipo es cada una.';
  }
}

export function explicarBloque(franja: Franja, bloque: Bloque): string {
  const { modo } = franja;
  switch (bloque.papel) {
    case 'lista':
      return explicarLista(franja, bloque);
    case 'caja':
      return 'Dieciséis bytes para lo que haya que guardar y dos direcciones: la función que lo copia o lo destruye y la que lo llama.';
    case 'objeto':
      return explicarObjeto(franja, bloque);
    case 'base':
      return 'Una parte entera del objeto, con su propia dirección. Un puntero a este tipo lleva aquí.';
    case 'tabla':
      if (bloque.id.endsWith('/segunda')) {
        return 'La que usa un puntero a la segunda base. Está pegada a la primera, y sus funciones reciben una dirección que hay que corregir.';
      }
      return modo.lenguaje === 'rust'
        ? 'Una para cada tipo que se usa como `dyn Forma`. Si el programa se compila por partes puede haber copias repetidas: por eso no conviene comparar dos punteros `dyn` para saber si son del mismo tipo.'
        : 'Hay una sola, y la comparten todos los objetos de ese tipo.';
    case 'clase':
      return 'Lo que la JVM sabe de la clase. Aquí están la tabla de métodos y, pegada detrás, la de interfaces.';
    case 'descripcion':
      return modo.lenguaje === 'java'
        ? 'Lo que la JVM sabe de la interfaz. En la llamada solo se usa su dirección, para compararla.'
        : 'El nombre del tipo y dónde están las descripciones de sus bases. La usan `typeid` y `dynamic_cast`, con las que el programa pregunta de qué tipo es un objeto, y también las excepciones.';
    case 'metodo':
      return 'La ficha de un método: dónde está su bytecode, sus contadores y por dónde se entra a su código compilado.';
    case 'busqueda':
      return 'Lo prepara la JVM cuando ve que por esta llamada pasan muchas clases. En la llamada solo va escrita la dirección de este par.';
    case 'resto':
      return 'Memoria que el sistema ya ha dado al programa y que nadie ha pedido todavía.';
  }
}

export function explicarPalabra({ modo, mundo }: Franja, palabra: Palabra): string {
  const { papel, id, bloque } = palabra;
  switch (papel) {
    case 'elemento':
      if (modo.lenguaje === 'java') {
        return 'Una referencia comprimida: cuatro bytes que, multiplicados por ocho, dan la dirección del objeto.';
      }
      return modo.lenguaje === 'rust'
        ? 'La primera mitad de un `Box<dyn Forma>`: dónde están los datos de la figura.'
        : 'Un puntero de ocho bytes. Dice dónde está la figura.';
    case 'tabla-del-elemento':
      return 'La segunda mitad de un `Box<dyn Forma>`: la tabla que dice qué se puede hacer con esos datos.';
    case 'trozo':
      return 'La palabra que `malloc` deja delante de cada trozo con lo que ocupa entero. Su último bit dice que el trozo anterior está en uso.';
    case 'sobrante':
      return id.endsWith('/sin-usar')
        ? 'Nadie ha escrito nunca aquí, y el sistema entrega la memoria a cero.'
        : '`malloc` da trozos de dieciséis en dieciséis bytes, de treinta y dos como poco. Esto se queda sin usar.';
    case 'puntero-a-tabla':
      return modo.lenguaje === 'c'
        ? 'Lo pone a mano quien crea la figura. Si se equivoca de tabla, el compilador no lo nota.'
        : 'Lo añade el compilador y lo escriben los constructores. Mientras trabaja el de la base lleva a la tabla de la base, y al final, a la primera función de la de su clase.';
    case 'funcion':
      return modo.lenguaje === 'c' && id.includes('/objeto-')
        ? 'La dirección de una función, repetida en cada objeto.'
        : 'La dirección de la función que le toca a este tipo.';
    case 'marca':
      return 'Ocho bytes para el candado del objeto, su código hash y su edad en el recolector. En uno recién creado valen uno.';
    case 'clase':
      return 'Cuatro bytes que dicen de qué clase es. Sumados a una dirección fija, llevan a ella.';
    case 'longitud':
      return 'Cuántos elementos tiene. En Java, una lista siempre lleva encima su longitud.';
    case 'campo':
      if (!esId(palabra)) return 'Una medida de la figura, en ocho bytes.';
      return mundo.bloques.some((uno) => uno.id === bloque && uno.papel === 'base')
        ? 'El número que distingue a la figura. Es lo que aporta `Nombrado`.'
        : 'El número que distingue a la figura.';
    case 'relleno':
      return 'Bytes que no guardan nada. Están para que lo que viene detrás empiece en un múltiplo de ocho.';
    case 'cima':
      return 'Cuánto hay que sumar para llegar al principio del objeto desde donde está el puntero a esta tabla.';
    case 'tipo':
      return 'Dónde está la descripción del tipo. Con ella puede preguntar el programa de qué tipo es un objeto.';
    case 'destructor':
      return 'Destruye el objeto y deja su memoria como está. Es lo que se usa con una variable local.';
    case 'destructor-con-borrado':
      return 'Destruye el objeto y libera su memoria. Es a la que llama `delete`.';
    case 'heredado':
      return 'Uno de los cinco métodos de `Object` que cualquier clase puede redefinir. Aquí nadie lo ha hecho.';
    case 'metodo':
      return 'Dónde está la ficha del método que le toca a esta clase.';
    case 'largo':
      return 'Cuántos huecos tiene la tabla de métodos de esta clase.';
    case 'interfaz':
      return 'De qué interfaz son los métodos. Se compara con la que se busca y, si no es, se pasa a la pareja siguiente.';
    case 'desde':
      return 'A cuántos bytes del principio de la clase están los métodos de esa interfaz.';
    case 'fin':
      return 'Un cero que cierra la lista de interfaces.';
    case 'interfaz-que-declara':
      return 'La interfaz en la que está escrita `area`. De su tabla sale el método.';
    case 'interfaz-de-la-llamada':
      return 'La interfaz del tipo de la lista. Aquí es la misma. Serían dos si `Forma` hubiera heredado `area` de otra interfaz.';
    case 'destruir':
      return 'Qué función destruye el valor. Una figura hecha de números no necesita ninguna, y `rustc` deja un cero.';
    case 'tamano':
      return 'Cuántos bytes ocupa el valor. Hace falta para liberarlo, porque el puntero no sabe de qué tipo es.';
    case 'alineacion':
      return 'En múltiplos de cuántos bytes puede empezar el valor.';
    case 'gestor':
      return 'La función que copia, mueve o destruye lo que hay dentro. Si aquí hay un cero, la `std::function` está vacía, y llamarla lanza `std::bad_function_call`.';
    case 'llamar':
      return 'La función que sabe de qué tipo es la figura y calcula su área. El bucle solo conoce su dirección.';
    case 'fuera':
      return 'La figura ocupa más de dieciséis bytes y no cabe dentro. Está aparte, en su propio trozo de `malloc`.';
    case 'entrada':
      return 'La dirección del código compilado. Si la JVM vuelve a compilar el método, cambia esta palabra.';
  }
}

/** Cuánto hay que restar en C para ir de la parte que recibe la función al principio de su `struct`. */
function restaEnC({ mundo }: Franja, figura: Funcion['figura']): number {
  const parte = mundo.bloques.find(
    (bloque) => bloque.papel === 'base' && bloque.figura === figura && bloque.id.endsWith('/forma'),
  );
  const objeto = mundo.bloques.find(({ id }) => id === parte?.padre);
  return (parte?.direccion ?? 0) - (objeto?.direccion ?? 0);
}

function explicarArea(franja: Franja, { figura, ordenes }: Funcion): string {
  const { clase } = FIGURAS[figura ?? 'circulo'];
  const { modo } = franja;
  if (modo.llamada === 'function') {
    return `Calcula el área. Recibe la dirección de la \`std::function\` y sabe dónde está la figura: ${ordenes.length === 1 ? 'ahí dentro, porque cabe' : 'en la dirección que hay guardada ahí, porque no cabía'}.`;
  }
  if (modo.lenguaje !== 'c') {
    return `Calcula el área. Da por hecho que la dirección que recibe es la de un \`${clase}\`.`;
  }
  const resta = restaEnC(franja, figura);
  return resta === 0
    ? `Calcula el área. Da por hecho que la dirección que recibe es la de un \`struct ${figura ?? ''}\`.`
    : `Calcula el área. Recibe la dirección de la parte \`struct forma\` y resta ${resta} para llegar al principio del \`struct ${figura ?? ''}\`. El compilador junta esa resta con la lectura de cada campo.`;
}

export function explicarFuncion(franja: Franja, funcion: Funcion): string {
  const { papel, figura, ordenes } = funcion;
  switch (papel) {
    case 'bucle':
      return figura === null
        ? 'El bucle que recorre la lista y suma las áreas. Hay uno para todas las figuras.'
        : `El bucle que suma las áreas, compilado solo para \`${FIGURAS[figura].clase}\`.`;
    case 'ajuste':
      return 'Recibe la dirección de una parte del objeto, le resta lo que falta hasta el principio y sigue en la función de verdad. En inglés se llama *thunk*.';
    case 'funcion':
      return figura === null || ordenes.length === 0
        ? 'Otra función de la figura. Esta llamada no la usa.'
        : explicarArea(franja, funcion);
    case 'reparto':
      return `Un trozo de código de la JVM, fuera de \`sumar\`. Lo usan todas las llamadas ${franja.mundo.bloques.some((bloque) => bloque.papel === 'busqueda') ? 'al mismo puesto de una tabla de interfaces' : 'a este hueco de la tabla'}. Busca el método y salta a su código.`;
  }
}

export function explicarRegistro(registro: string): string {
  switch (registro) {
    case 'rip':
      return 'Dice por dónde va el programa. Aquí se ve dónde empieza la función en la que está; dentro de ella avanza instrucción a instrucción.';
    case DESTINO:
      return 'La dirección que se ha leído para saltar a ella. En la máquina no pasa por ningún registro que se pueda nombrar: la misma instrucción la lee y salta.';
    case 'rdi':
    case 'rsi':
      return 'Lleva la dirección que recibe la función, y se queda ahí hasta que se leen los campos.';
    default:
      return 'Guarda lo que se acaba de leer hasta que otro paso lo use.';
  }
}

export function explicarSuma({ mundo }: Franja): string {
  return mundo.funciones.some(({ papel, figura }) => papel === 'bucle' && figura === null)
    ? 'Cada área vuelve en `xmm0` y se suma después. Mientras dura la llamada, la suma espera en la pila, porque la función puede cambiar los registros de decimales.'
    : 'Va en un registro de los que guardan decimales durante todo el bucle.';
}
