/**
 * La máquina: unos nodos en memoria, los punteros compartidos y unos hilos que avanzan de paso en paso. Cada
 * paso toca la memoria compartida una vez como mucho, menos el de retirar, que lee el valor, borra lo anotado y
 * deja el nodo en la lista.
 *
 * Las direcciones se repiten a propósito. Cada hilo guarda en un cajón las que libera y pide de ahí las
 * siguientes, la última la primera, como hace `malloc` en glibc con su caché por hilo.
 */
import type {
  Anotada,
  Compartido,
  Configuracion,
  Direccion,
  Estado,
  Hilo,
  NombreDePaso,
  NombreDeRegistro,
  Nodo,
  Operacion,
  Puntero,
  Retirado,
  Sorpresa,
  Suceso,
} from './tipos.ts';

const NULO: Puntero = { a: null, cuenta: 0, vida: 0 };

/** `A`, `B`… y, si se acaban, `A2`, `B2`… */
const letra = (orden: number): Direccion =>
  String.fromCodePoint(65 + (orden % 26)) + (orden < 26 ? '' : String(Math.floor(orden / 26) + 1));

/** Lo que compara un CAS: la dirección y, si lo lleva, el contador. La vida no la ve nadie. */
export const parecenIguales = (uno: Puntero, otro: Puntero): boolean =>
  uno.a === otro.a && uno.cuenta === otro.cuenta;

export const nodoEn = (nodos: readonly Nodo[], direccion: Direccion | null): Nodo | undefined =>
  nodos.find((nodo) => nodo.direccion === direccion);

/** Los nodos a los que se llega siguiendo punteros, sin entrar en los liberados. */
export function alcanzables(nodos: readonly Nodo[], desde: Puntero): readonly Nodo[] {
  const vistos: Nodo[] = [];
  let nodo = nodoEn(nodos, desde.a);
  while (nodo !== undefined && nodo.estado !== 'libre' && !vistos.includes(nodo)) {
    vistos.push(nodo);
    nodo = nodoEn(nodos, nodo.siguiente.a);
  }
  return vistos;
}

/** Lo que hay guardado, desde lo que se sacaría primero. */
export function contenido({ estructura, nodos, cabeza }: Estado): readonly number[] {
  const valores = alcanzables(nodos, cabeza).map(({ valor }) => valor);
  return estructura === 'cola' ? valores.slice(1) : valores;
}

/** Si un hilo ya ha cambiado la estructura y solo le queda recoger lo suyo. */
export const haHechoSuEfecto = ({ paso }: Hilo): boolean =>
  paso === 'mover-final' || paso === 'retirar' || paso === 'salir';

export function iniciar(configuracion: Configuracion): Estado {
  const { inicial, estructura, hilos } = configuracion;
  // La cola lleva siempre delante un nodo cuyo valor ya no cuenta.
  const valores = estructura === 'cola' ? [0, ...inicial] : inicial;
  const apuntar = (orden: number): Puntero =>
    orden < valores.length ? { a: letra(orden), cuenta: 0, vida: 1 } : NULO;
  return {
    ...configuracion,
    nodos: valores.map((valor, orden) => ({
      direccion: letra(orden),
      estado: 'en-uso',
      vida: 1,
      valor,
      siguiente: estructura === 'publicado' ? NULO : apuntar(orden + 1),
    })),
    cabeza: apuntar(0),
    final: estructura === 'cola' ? apuntar(valores.length - 1) : NULO,
    epoca: 0,
    marcha: hilos.map(() => ({
      acabadas: 0,
      paso: null,
      registros: {},
      valor: null,
      peligros: [],
      dentro: null,
      cajon: [],
      historia: [],
    })),
    retirados: [],
    rotura: null,
  };
}

// ------------------------------------------------------------------------------ Los pasos de cada operación

/** Si los hilos avisan de cuándo entran a seguir punteros y de cuándo salen. */
export const conRegion = ({ recuperacion }: Configuracion): boolean =>
  recuperacion === 'epocas' || recuperacion === 'rcu';

/** Los pasos de una operación, en el orden en que se darían si nadie molestara. */
export function pasosDe(configuracion: Configuracion, { tipo }: Operacion): readonly NombreDePaso[] {
  const { estructura, recuperacion } = configuracion;
  const peligro = recuperacion === 'peligro';
  const proteger = (...pasos: readonly NombreDePaso[]): readonly NombreDePaso[] =>
    conRegion(configuracion) ? ['entrar', ...pasos, 'salir'] : pasos;
  if (tipo === 'publicar') return ['crear', 'cambiar', 'retirar'];
  if (tipo === 'leer') {
    return peligro
      ? ['leer-cabeza', 'anotar', 'comprobar', 'leer-valor']
      : proteger('leer-cabeza', 'leer-valor');
  }
  if (estructura === 'pila') {
    if (tipo === 'meter') return ['crear', 'cambiar'];
    return peligro
      ? ['leer-cabeza', 'anotar', 'comprobar', 'seguir', 'cambiar', 'retirar']
      : proteger('leer-cabeza', 'seguir', 'cambiar', 'retirar');
  }
  if (tipo === 'meter') {
    return peligro
      ? ['crear', 'leer-final', 'anotar', 'comprobar', 'seguir', 'ayudar', 'enlazar', 'mover-final']
      : proteger('crear', 'leer-final', 'seguir', 'comprobar', 'ayudar', 'enlazar', 'mover-final');
  }
  return peligro
    ? [
        'leer-cabeza',
        'anotar',
        'comprobar',
        'leer-final',
        'seguir',
        'anotar-siguiente',
        'comprobar-siguiente',
        'ayudar',
        'leer-valor',
        'cambiar',
        'retirar',
      ]
    : proteger(
        'leer-cabeza',
        'leer-final',
        'seguir',
        'comprobar',
        'ayudar',
        'leer-valor',
        'cambiar',
        'retirar',
      );
}

/** La operación que un hilo tiene entre manos o que empezará en su próximo paso. */
export const operacionDe = ({ hilos, marcha }: Estado, hilo: number): Operacion | undefined =>
  hilos[hilo - 1]?.[marcha[hilo - 1]?.acabadas ?? 0];

/** El paso que daría un hilo si avanzara. */
export function pasoDe(estado: Estado, hilo: number): NombreDePaso | null {
  const operacion = operacionDe(estado, hilo);
  if (operacion === undefined) return null;
  return estado.marcha[hilo - 1]?.paso ?? pasosDe(estado, operacion)[0] ?? null;
}

// ---------------------------------------------------------------------------------------- Dar un paso

export interface Avance {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** A dónde va un hilo después de un paso. */
type Destino =
  | NombreDePaso
  /** La operación ha acabado y devuelve esto. */
  | { readonly devuelve: number | null };

/** Un paso a medio dar: el estado que va cambiando y lo que hay que contar. */
class Obra {
  estado: Estado;
  readonly sucesos: Suceso[] = [];
  readonly yo: number;

  constructor(estado: Estado, yo: number) {
    this.estado = estado;
    this.yo = yo;
  }

  get hilo(): Hilo {
    const hilo = this.estado.marcha[this.yo - 1];
    if (hilo === undefined) throw new RangeError(`no hay hilo ${this.yo}`);
    return hilo;
  }

  poner(cambios: Partial<Estado>): void {
    this.estado = { ...this.estado, ...cambios };
  }

  ponerHilo(cambios: Partial<Hilo>): void {
    this.poner({
      marcha: this.estado.marcha.map((uno, orden) => (orden === this.yo - 1 ? { ...uno, ...cambios } : uno)),
    });
  }

  ponerNodo(direccion: Direccion | null, cambios: Partial<Nodo>): void {
    this.poner({
      nodos: this.estado.nodos.map((nodo) => (nodo.direccion === direccion ? { ...nodo, ...cambios } : nodo)),
    });
  }

  registro(nombre: NombreDeRegistro): Puntero {
    return this.hilo.registros[nombre] ?? NULO;
  }

  /** El hilo se queda con una dirección, y la mesa apunta qué nodo hay ahora en ella. */
  guardar(nombre: NombreDeRegistro, { a, cuenta }: Puntero): void {
    const vida = nodoEn(this.estado.nodos, a)?.vida ?? 0;
    this.ponerHilo({ registros: { ...this.hilo.registros, [nombre]: { a, cuenta, vida } } });
  }

  llamar(donde: 'cabeza' | 'final'): Compartido {
    return this.estado.estructura === 'publicado' ? 'publicado' : donde;
  }

  leerPuntero(donde: 'cabeza' | 'final', registro: NombreDeRegistro): Puntero {
    const ve = this.estado[donde];
    this.guardar(registro, ve);
    this.sucesos.push({
      tipo: 'lee-puntero',
      hilo: this.yo,
      donde: this.llamar(donde),
      de: null,
      ve,
      registro,
      sorpresa: null,
    });
    return ve;
  }

  /** Lo que el programa no ve de un nodo al que llega con un puntero viejo. */
  sorpresa({ vida }: Puntero, nodo: Nodo): Sorpresa | null {
    if (nodo.estado === 'libre') return 'liberado';
    return nodo.vida === vida ? null : 'es-otro';
  }

  /** Sigue un puntero. Si el nodo está liberado, el programa se rompe aquí y no hay nodo que devolver. */
  tocar({ a }: Puntero): Nodo | null {
    const nodo = nodoEn(this.estado.nodos, a);
    // Con `contador` los nodos no vuelven nunca al sistema, y leer uno que está en un cajón no rompe nada.
    if (nodo !== undefined && (nodo.estado !== 'libre' || this.estado.recuperacion === 'contador')) {
      return nodo;
    }
    const direccion = a ?? 'nullptr';
    this.poner({ rotura: { hilo: this.yo, direccion } });
    this.sucesos.push({ tipo: 'lee-liberado', hilo: this.yo, direccion });
    return null;
  }

  /** Pide memoria: antes la última que liberó este hilo y, si no tiene, una dirección nueva. */
  crear(valor: number, siguiente: Puntero): void {
    const { nodos, recuperacion, estructura } = this.estado;
    const [usada, ...cajon] = this.hilo.cajon;
    const direccion = usada ?? letra(nodos.length);
    const antes = nodoEn(nodos, usada ?? null);
    const vida = (antes?.vida ?? 0) + 1;
    // En la cola, el contador de `sig` sigue donde estaba, como en el artículo de Michael y Scott. En la pila, `sig`
    // es un puntero sin más: el número lo lleva solo la cabeza.
    const cuenta = recuperacion === 'contador' && estructura === 'cola' ? (antes?.siguiente.cuenta ?? 0) : 0;
    const nodo: Nodo = {
      direccion,
      estado: 'en-uso',
      vida,
      valor,
      siguiente: { ...siguiente, cuenta },
    };
    this.poner({ nodos: antes === undefined ? [...nodos, nodo] : nodos });
    this.ponerNodo(direccion, nodo);
    this.ponerHilo({ cajon });
    this.guardar('nuevo', { a: direccion, cuenta: 0, vida });
    this.sucesos.push({ tipo: 'crea', hilo: this.yo, direccion, valor, vida });
  }

  /** Lo que se deja en un puntero compartido: con `contador`, un número más que lo que había. */
  sucesor({ a, vida }: Puntero, habia: Puntero): Puntero {
    return { a, vida, cuenta: this.estado.recuperacion === 'contador' ? habia.cuenta + 1 : 0 };
  }

  /** CAS sobre `cabeza`, `final` o el `sig` de un nodo. */
  cas(
    donde: 'cabeza' | 'final' | { readonly siguienteDe: Nodo },
    esperado: Puntero,
    deseado: Puntero,
    para: Extract<Suceso, { tipo: 'cas' }>['para'],
  ): boolean {
    const encontrado = typeof donde === 'string' ? this.estado[donde] : donde.siguienteDe.siguiente;
    const nuevo = this.sucesor(deseado, encontrado);
    const acierta = parecenIguales(esperado, encontrado);
    const detras = para === 'sacar' ? nodoEn(this.estado.nodos, encontrado.a)?.siguiente : undefined;
    const enganado = acierta && detras !== undefined && detras.a !== deseado.a;
    this.sucesos.push({
      tipo: 'cas',
      hilo: this.yo,
      donde: typeof donde === 'string' ? donde : 'siguiente',
      de: typeof donde === 'string' ? null : donde.siguienteDe.direccion,
      esperado,
      encontrado,
      nuevo,
      acierta,
      iba: enganado ? detras : null,
      para,
    });
    if (!acierta) return false;
    if (typeof donde === 'string') this.poner({ [donde]: nuevo });
    else this.ponerNodo(donde.siguienteDe.direccion, { siguiente: nuevo });
    return true;
  }

  retirar(nodo: Nodo): void {
    const { recuperacion, epoca, marcha, retirados } = this.estado;
    const { direccion } = nodo;
    if (recuperacion === 'inmediata' || recuperacion === 'contador') {
      this.liberar(direccion, this.yo);
      return;
    }
    this.ponerNodo(direccion, { estado: 'retirado' });
    this.sucesos.push({
      tipo: 'retira',
      hilo: this.yo,
      direccion,
      seLiberara: recuperacion !== 'nunca',
    });
    if (recuperacion === 'nunca') return;
    const lectores = marcha.flatMap(({ dentro }, orden) => (dentro === null ? [] : [orden + 1]));
    const retirado: Retirado = {
      direccion,
      hilo: this.yo,
      epoca,
      lectores: recuperacion === 'rcu' ? lectores : [],
    };
    this.poner({ retirados: [...retirados, retirado] });
  }

  /** Devuelve la memoria al cajón de quien la retiró. */
  liberar(direccion: Direccion, dueno: number): void {
    const miran = this.estado.marcha.flatMap((uno, orden) =>
      orden !== this.yo - 1 && Object.values(uno.registros).some(({ a }) => a === direccion)
        ? [orden + 1]
        : [],
    );
    this.ponerNodo(direccion, { estado: 'libre' });
    this.poner({
      retirados: this.estado.retirados.filter((uno) => uno.direccion !== direccion),
      marcha: this.estado.marcha.map((uno, orden) =>
        orden === dueno - 1 ? { ...uno, cajon: [direccion, ...uno.cajon] } : uno,
      ),
    });
    this.sucesos.push({ tipo: 'libera', hilo: dueno, direccion, miran });
  }
}

/** Hace un paso y dice cuál va después; `null` si el programa se ha roto. */
function ejecutar(obra: Obra, operacion: Operacion, paso: NombreDePaso): Destino | null {
  const { estado, yo, hilo } = obra;
  const { estructura, recuperacion, sinMirar } = estado;
  const { tipo } = operacion;
  const pasos = pasosDe(estado, operacion);
  const despues = pasos[pasos.indexOf(paso) + 1] ?? null;
  const fin = (resultado: number | null): Destino => {
    if (!conRegion(estado) || !pasos.includes('salir')) return { devuelve: resultado };
    obra.ponerHilo({ valor: resultado });
    return 'salir';
  };
  /** Por dónde se entra en la estructura: la cola se alarga por el final, y lo demás va por la cabeza. */
  const [extremo, principal] =
    estructura === 'cola' && tipo === 'meter'
      ? (['final', 'final'] as const)
      : (['cabeza', 'viejo'] as const);
  const volver: NombreDePaso = extremo === 'final' ? 'leer-final' : 'leer-cabeza';
  /** En la cola, con `sig` ya leído y comprobado. */
  const decidir = (): Destino => {
    const siguiente = obra.registro('siguiente').a;
    if (tipo === 'meter') return siguiente === null ? 'enlazar' : 'ayudar';
    if (siguiente === null) return fin(null);
    return obra.registro('viejo').a === obra.registro('final').a ? 'ayudar' : 'leer-valor';
  };

  switch (paso) {
    case 'entrar':
      obra.ponerHilo({ dentro: estado.epoca });
      obra.sucesos.push({
        tipo: 'entra',
        hilo: yo,
        epoca: recuperacion === 'epocas' ? estado.epoca : null,
      });
      return despues;
    case 'crear': {
      if (!('valor' in operacion)) return despues;
      if (estructura !== 'pila') {
        obra.crear(operacion.valor, NULO);
        return despues;
      }
      obra.crear(operacion.valor, estado.cabeza);
      obra.leerPuntero('cabeza', 'viejo');
      return despues;
    }
    case 'leer-cabeza':
      return obra.leerPuntero('cabeza', 'viejo').a === null ? fin(null) : despues;
    case 'leer-final':
      obra.leerPuntero('final', 'final');
      return despues;
    case 'anotar':
    case 'anotar-siguiente': {
      const { a } = obra.registro(paso === 'anotar' ? principal : 'siguiente');
      const [primero = null, segundo = null] = hilo.peligros;
      // Son dos punteros distintos. Al anotar otra vez el primero, el segundo se queda como estaba.
      const quedan = paso === 'anotar' ? [a, segundo] : [primero, a];
      obra.ponerHilo({ peligros: quedan.filter((uno) => uno !== null) });
      obra.sucesos.push({ tipo: 'anota', hilo: yo, direccion: a });
      return despues;
    }
    case 'comprobar':
    case 'comprobar-siguiente': {
      const esperado = obra.registro(principal);
      const encontrado = estado[extremo];
      const sigue = parecenIguales(esperado, encontrado);
      obra.sucesos.push({
        tipo: 'comprueba',
        hilo: yo,
        donde: obra.llamar(extremo),
        esperado,
        encontrado,
        sigue,
      });
      if (!sigue) return volver;
      // Sin punteros de peligro, la cola comprueba después de leer `sig`, y ya sabe lo que toca.
      return estructura === 'cola' && (paso === 'comprobar-siguiente' || recuperacion !== 'peligro')
        ? decidir()
        : despues;
    }
    case 'seguir': {
      const nodo = obra.tocar(obra.registro(principal));
      if (nodo === null) return null;
      const { siguiente, direccion } = nodo;
      obra.guardar('siguiente', siguiente);
      obra.sucesos.push({
        tipo: 'lee-puntero',
        hilo: yo,
        donde: 'siguiente',
        de: direccion,
        ve: siguiente,
        registro: 'siguiente',
        sorpresa: obra.sorpresa(obra.registro(principal), nodo),
      });
      return estructura === 'cola' && tipo === 'meter' && recuperacion === 'peligro' ? decidir() : despues;
    }
    case 'enlazar': {
      const ultimo = obra.tocar(obra.registro('final'));
      if (ultimo === null) return null;
      const acierta = obra.cas(
        { siguienteDe: ultimo },
        obra.registro('siguiente'),
        obra.registro('nuevo'),
        'enlazar',
      );
      return acierta ? despues : volver;
    }
    case 'ayudar':
      obra.cas('final', obra.registro('final'), obra.registro('siguiente'), 'ayudar');
      return volver;
    case 'mover-final':
      obra.cas('final', obra.registro('final'), obra.registro('nuevo'), 'mover-final');
      return fin(null);
    case 'leer-valor': {
      const puntero = obra.registro(estructura === 'cola' ? 'siguiente' : 'viejo');
      const nodo = obra.tocar(puntero);
      if (nodo === null) return null;
      const { direccion, valor } = nodo;
      const sorpresa = obra.sorpresa(puntero, nodo);
      obra.sucesos.push({ tipo: 'lee-valor', hilo: yo, direccion, valor, sorpresa });
      if (tipo === 'leer') return fin(valor);
      obra.ponerHilo({ valor });
      return despues;
    }
    case 'cambiar': {
      const [viejo, nuevo] = [obra.registro('viejo'), obra.registro('nuevo')];
      if (tipo === 'publicar') {
        const { cabeza } = estado;
        obra.guardar('viejo', cabeza);
        const puesto = obra.sucesor(nuevo, cabeza);
        obra.poner({ cabeza: puesto });
        obra.sucesos.push({ tipo: 'cambia', hilo: yo, nuevo: puesto, habia: cabeza });
        return despues;
      }
      if (tipo === 'sacar') {
        return obra.cas('cabeza', viejo, obra.registro('siguiente'), 'sacar') ? despues : volver;
      }
      if (sinMirar === true) {
        const { cabeza } = estado;
        const quedan = alcanzables(estado.nodos, nuevo).map(({ direccion }) => direccion);
        const sePierde = cabeza.a !== null && !quedan.includes(cabeza.a);
        obra.sucesos.push({ tipo: 'escribe-sin-mirar', hilo: yo, nuevo, habia: cabeza, sePierde });
        obra.poner({ cabeza: nuevo });
        return fin(null);
      }
      if (obra.cas('cabeza', viejo, nuevo, 'meter')) return fin(null);
      obra.guardar('viejo', estado.cabeza);
      obra.ponerNodo(nuevo.a, { siguiente: { ...estado.cabeza, cuenta: 0 } });
      return 'cambiar';
    }
    case 'retirar': {
      const viejo = obra.registro('viejo');
      const nodo = obra.tocar(viejo);
      if (nodo === null) return null;
      if (estructura === 'pila') {
        obra.ponerHilo({ valor: nodo.valor });
        obra.sucesos.push({
          tipo: 'lee-valor',
          hilo: yo,
          direccion: nodo.direccion,
          valor: nodo.valor,
          sorpresa: obra.sorpresa(viejo, nodo),
        });
      }
      obra.ponerHilo({ peligros: [] });
      obra.retirar(nodo);
      return fin(tipo === 'publicar' ? null : obra.hilo.valor);
    }
    case 'salir':
      obra.ponerHilo({ dentro: null });
      obra.poner({
        retirados: obra.estado.retirados.map((uno) => ({
          ...uno,
          lectores: uno.lectores.filter((lector) => lector !== yo),
        })),
      });
      obra.sucesos.push({ tipo: 'sale', hilo: yo });
      return { devuelve: hilo.valor };
  }
}

/** Da un paso con un hilo que tiene algo que hacer. */
export function avanzar(estado: Estado, yo: number): Avance | null {
  const operacion = operacionDe(estado, yo);
  const paso = pasoDe(estado, yo);
  if (operacion === undefined || paso === null || estado.rotura !== null) return null;
  const obra = new Obra(estado, yo);
  if (obra.hilo.paso === null) {
    const empezada: Anotada = {
      resultado: undefined,
      despuesDe: estado.marcha.map(({ acabadas }) => acabadas),
    };
    obra.ponerHilo({ historia: [...obra.hilo.historia, empezada] });
  }
  const destino = ejecutar(obra, operacion, paso);
  if (destino === null) return { estado: obra.estado, sucesos: obra.sucesos };
  if (typeof destino === 'string') {
    obra.ponerHilo({ paso: destino });
    return { estado: obra.estado, sucesos: obra.sucesos };
  }
  const { devuelve: resultado } = destino;
  const { historia, acabadas } = obra.hilo;
  const [ultima] = historia.slice(-1);
  obra.ponerHilo({
    acabadas: acabadas + 1,
    paso: null,
    registros: {},
    valor: null,
    peligros: [],
    historia: [...historia.slice(0, -1), ...(ultima === undefined ? [] : [{ ...ultima, resultado }])],
  });
  if (operacion.tipo === 'sacar' || operacion.tipo === 'leer') {
    obra.sucesos.push({ tipo: 'devuelve', hilo: yo, resultado });
  }
  if (acabadas + 1 === estado.hilos[yo - 1]?.length) obra.sucesos.push({ tipo: 'acaba', hilo: yo });
  return { estado: obra.estado, sucesos: obra.sucesos };
}

// ------------------------------------------------------------------------------------------- Recoger

/** Los hilos que impiden liberar un nodo retirado. */
export function quienImpide({ recuperacion, marcha }: Estado, retirado: Retirado): readonly number[] {
  if (recuperacion === 'rcu') return retirado.lectores;
  return marcha.flatMap(({ peligros, dentro }, orden) => {
    // Con épocas, quien entró en una deja pasar a la siguiente, pero no a la de después.
    const impide =
      recuperacion === 'peligro'
        ? peligros.includes(retirado.direccion)
        : dentro !== null && dentro <= retirado.epoca;
    return impide ? [orden + 1] : [];
  });
}

/** Con épocas, si todos los que están dentro han entrado en la actual. */
const puedeAvanzarLaEpoca = ({ marcha, epoca }: Estado): boolean =>
  marcha.every(({ dentro }) => dentro === null || dentro === epoca);

/** Épocas que tienen que pasar desde que se retira un nodo hasta que se libera. */
const ESPERA_EN_EPOCAS = 2;

/** Libera lo que ya no espera nadie; `null` si no hay nada que hacer. */
export function recoger(estado: Estado): Avance | null {
  const { recuperacion, retirados, epoca } = estado;
  if (retirados.length === 0 || estado.rotura !== null) return null;
  const obra = new Obra(estado, 0);
  let ahora = epoca;
  if (recuperacion === 'epocas' && puedeAvanzarLaEpoca(estado)) {
    ahora += 1;
    obra.poner({ epoca: ahora });
    obra.sucesos.push({ tipo: 'avanza-la-epoca', epoca: ahora });
  }
  const listos = retirados.filter((retirado) =>
    recuperacion === 'epocas'
      ? retirado.epoca + ESPERA_EN_EPOCAS <= ahora
      : quienImpide(estado, retirado).length === 0,
  );
  for (const { direccion, hilo } of listos) obra.liberar(direccion, hilo);
  return obra.sucesos.length === 0 ? null : { estado: obra.estado, sucesos: obra.sucesos };
}
