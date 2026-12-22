/** Cada paso de una operación, como está escrito en C++. */
import { pasosDe } from './maquina.ts';
import type { Configuracion, NombreDePaso, Operacion } from './tipos.ts';

export interface PasoEscrito {
  readonly paso: NombreDePaso;
  readonly codigo: readonly string[];
}

/** Lo que se hace con el nodo que se ha quitado. */
const RETIRAR: Readonly<Record<Configuracion['recuperacion'], string>> = {
  nunca: '/* viejo se queda sin liberar */',
  inmediata: 'delete viejo;',
  contador: 'cajon.push(viejo.p);',
  peligro: 'retirar(viejo);',
  epocas: 'retirar(viejo, epoca.load());',
  rcu: 'call_rcu(viejo);',
};

function escribir(configuracion: Configuracion, operacion: Operacion, paso: NombreDePaso): readonly string[] {
  const { estructura, recuperacion, sinMirar } = configuracion;
  const { tipo } = operacion;
  const cabeza = estructura === 'publicado' ? 'actual' : 'cabeza';
  // Con contador, un puntero compartido son dos cosas, y para seguirlo se usa la primera.
  const [flecha, con] = recuperacion === 'contador' ? ['.p->', true] : ['->', false];
  const alMeterEnCola = estructura === 'cola' && tipo === 'meter';
  const [extremo, suyo] = alMeterEnCola ? ['final', 'ultimo'] : [cabeza, 'viejo'];
  const conSalida = pasosDe(configuracion, operacion).includes('salir');
  // Lo que se ha anotado se borra al acabar. Quien publica no ha anotado nada.
  const olvidar =
    recuperacion === 'peligro' && tipo !== 'publicar'
      ? [
          estructura === 'cola' && tipo === 'sacar'
            ? 'peligro[yo] = peligro2[yo] = nullptr;'
            : 'peligro[yo] = nullptr;',
        ]
      : [];
  // Quien ha avisado de que entraba tiene que avisar de que sale, también si no había nada.
  const vacia = conSalida ? 'goto fuera;' : 'return vacia;';
  const siNo = (que: string): string =>
    olvidar.length === 0 ? `if (!${que}) ${vacia}` : `if (!${que}) { ${olvidar.join(' ')} ${vacia} }`;
  const cas = (donde: string, esperado: string, nuevo: string): string =>
    con
      ? `cas(${donde}, ${esperado}, {${nuevo}, ${esperado}.n + 1})`
      : `cas(${donde}, ${esperado}, ${nuevo})`;
  const soloNodo = (puntero: string): string => (con ? `${puntero}.p` : puntero);

  switch (paso) {
    case 'entrar':
      return [recuperacion === 'rcu' ? 'rcu_read_lock();' : 'entrar(epoca.load());'];
    case 'salir':
      return [
        recuperacion === 'rcu' ? 'rcu_read_unlock();' : 'salir();',
        ...(tipo === 'sacar' || tipo === 'leer' ? ['return v;'] : []),
      ];
    case 'crear': {
      const crear = `nuevo = new nodo{${'valor' in operacion ? operacion.valor : ''}};`;
      return estructura === 'pila'
        ? [crear, 'viejo = cabeza.load();', `nuevo->sig = ${soloNodo('viejo')};`]
        : [crear];
    }
    case 'leer-cabeza':
      return [`viejo = ${cabeza}.load();`, ...(estructura === 'pila' ? [siNo(soloNodo('viejo'))] : [])];
    case 'leer-final':
      return ['ultimo = final.load();'];
    case 'anotar':
      return [`peligro[yo] = ${suyo};`];
    case 'comprobar':
      return [
        `if (${extremo}.load() != ${suyo}) goto otra;`,
        ...(estructura === 'cola' && tipo === 'sacar' && recuperacion !== 'peligro'
          ? [siNo(soloNodo('sig'))]
          : []),
      ];
    case 'seguir':
      return [`sig = ${suyo}${flecha}sig.load();`];
    case 'anotar-siguiente':
      return ['peligro2[yo] = sig;'];
    case 'comprobar-siguiente':
      return ['if (cabeza.load() != viejo) goto otra;', siNo('sig')];
    case 'enlazar':
      return [`if (!${cas(`ultimo${flecha}sig`, 'sig', 'nuevo')}) goto otra;`];
    case 'ayudar': {
      const quien = alMeterEnCola ? soloNodo('sig') : `${soloNodo('viejo')} == ${soloNodo('ultimo')}`;
      return [`if (${quien}) { ${cas('final', 'ultimo', soloNodo('sig'))}; goto otra; }`];
    }
    case 'mover-final':
      return [`${cas('final', 'ultimo', 'nuevo')};`, ...olvidar];
    case 'leer-valor':
      return estructura === 'cola'
        ? [`v = sig${flecha}valor;`]
        : ['v = viejo->valor;', ...olvidar, ...(conSalida ? [] : ['return v;'])];
    case 'cambiar':
      if (tipo === 'publicar') return ['viejo = actual.exchange(nuevo);'];
      if (tipo === 'sacar') return [`if (!${cas('cabeza', 'viejo', soloNodo('sig'))}) goto otra;`];
      return sinMirar === true
        ? ['cabeza.store(nuevo);']
        : [`while (!${cas('cabeza', 'viejo', 'nuevo')})`, `  nuevo->sig = ${soloNodo('viejo')};`];
    case 'retirar':
      return [
        ...(estructura === 'pila' ? [`v = viejo${flecha}valor;`] : []),
        ...olvidar,
        RETIRAR[recuperacion],
        ...(tipo === 'sacar' && !conSalida ? ['return v;'] : []),
      ];
  }
}

/** Una operación entera, paso a paso. `otra` es el paso en el que se vuelve a empezar. */
export const escribirOperacion = (
  configuracion: Configuracion,
  operacion: Operacion,
): readonly PasoEscrito[] =>
  pasosDe(configuracion, operacion).map((paso) => ({
    paso,
    codigo: escribir(configuracion, operacion, paso),
  }));

/** El código de un paso en un renglón. */
export const codigoDelPaso = (
  configuracion: Configuracion,
  operacion: Operacion,
  paso: NombreDePaso,
): string =>
  escribir(configuracion, operacion, paso)
    .map((renglon) => renglon.trim())
    .join(' ');

/** `meter(4)`, `sacar()`. */
export const llamada = (operacion: Operacion): string =>
  'valor' in operacion ? `${operacion.tipo}(${operacion.valor})` : `${operacion.tipo}()`;
