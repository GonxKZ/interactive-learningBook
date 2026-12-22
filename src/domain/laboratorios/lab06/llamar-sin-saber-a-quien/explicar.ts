/** Qué es cada pieza y qué quiere decir lo que vale. */
import { FIGURAS } from '../comun/figuras.ts';
import type { Franja } from './maquina.ts';
import type { Bloque, Funcion, Modo, Palabra } from './tipos.ts';

export function explicarFranja(modo: Modo): string {
  switch (modo.lenguaje) {
    case 'c':
      return {
        tabla:
          'Cada `struct` lleva la dirección de una tabla con sus funciones. Lo escribe todo el programador, y el compilador no comprueba que la tabla sea la suya.',
        'funcion-en-el-objeto':
          'Cada `struct` lleva dentro las direcciones de sus funciones. Se lee una palabra menos en cada llamada, y el objeto crece con cada función.',
        directa: 'El programa sabe de qué tipo es cada lista y llama a la función por su nombre.',
      }[modo.llamada];
    case 'cpp':
      return {
        virtual:
          'El compilador mete en cada objeto un puntero a la tabla de su clase. Se paga por objeto, aunque nadie llame a `area`.',
        final:
          'Nadie puede heredar de una clase `final`, así que el compilador sabe a qué función va la llamada y la copia en el bucle. El objeto sigue llevando su puntero a la tabla.',
        plantilla:
          'Sin funciones virtuales. El compilador escribe un bucle para cada tipo, y las figuras van una detrás de otra en la lista.',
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

function explicarObjeto({ modo }: Franja, { figura }: Bloque): string {
  const { clase } = FIGURAS[figura ?? 'circulo'];
  switch (modo.lenguaje) {
    case 'c':
      return `Un \`struct ${figura ?? ''}\`: lo que dice qué funciones son las suyas y, detrás, sus medidas.`;
    case 'cpp':
      return modo.llamada === 'plantilla' || modo.llamada === 'function'
        ? `Un \`${clase}\` sin funciones virtuales: solo están sus medidas.`
        : `Un objeto \`${clase}\`: el puntero que añade el compilador y sus medidas.`;
    case 'java':
      return `Un objeto \`${clase}\`: doce bytes de cabecera, sus medidas y lo que haga falta para acabar en un múltiplo de ocho.`;
    case 'rust':
      return `Un \`${clase}\`: solo sus medidas. No hay nada en él que diga de qué tipo es.`;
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
        ? 'Hay una por cada pareja de tipo y rasgo que se usa con `dyn`. La comparten todos los punteros a ese tipo.'
        : 'Hay una sola, y la comparten todos los objetos de ese tipo.';
    case 'clase':
      return 'Lo que la JVM sabe de la clase. Aquí están la tabla de métodos y, pegada detrás, la de interfaces.';
    case 'descripcion':
      return modo.lenguaje === 'java'
        ? 'Lo que la JVM sabe de la interfaz. En la llamada solo se usa su dirección, para compararla.'
        : 'El nombre del tipo y el de sus bases. Lo usan `typeid`, `dynamic_cast` y las excepciones.';
    case 'metodo':
      return 'La ficha de un método: su bytecode, sus contadores y por dónde se entra a su código compilado.';
    case 'busqueda':
      return 'Lo que deja preparado quien llama, para que el reparto sepa qué interfaz tiene que buscar.';
    case 'resto':
      return 'Memoria que el sistema ya ha dado al programa y que nadie ha pedido todavía.';
  }
}

export function explicarPalabra({ modo }: Franja, { papel, id }: Palabra): string {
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
        : 'Lo añade el compilador y lo escribe el constructor. Lleva a la primera función de la tabla de su clase.';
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
      return id.endsWith('/id')
        ? 'El número que distingue a la figura. Es lo que aporta `Nombrado`.'
        : 'Una medida de la figura, en ocho bytes.';
    case 'relleno':
      return 'Bytes que no guardan nada. Están para que lo que viene detrás empiece en un múltiplo de ocho.';
    case 'cima':
      return 'Cuánto hay que sumar para llegar al principio del objeto desde donde está el puntero a esta tabla.';
    case 'tipo':
      return 'Dónde está la descripción del tipo. La necesitan `typeid` y `dynamic_cast`.';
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
    case 'interfaz-buscada':
      return 'Una dirección que escribe el compilador en el sitio de la llamada.';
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

export function explicarFuncion({ papel, figura, ordenes }: Funcion): string {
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
        : `Calcula el área. Da por hecho que la dirección que recibe es la de un \`${FIGURAS[figura].clase}\`.`;
  }
}
