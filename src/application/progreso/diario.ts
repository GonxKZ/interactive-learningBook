/**
 * Un almacén que tarda en abrirse y no pierde nada mientras tanto.
 *
 * El almacén de verdad hay que descargarlo, y escribe en diferido. Por eso cada cosa se apunta antes en un
 * diario, que se escribe en el acto, y se tacha cuando el almacén la tiene. Si la página se cierra entre lo
 * uno y lo otro, el apunte sigue ahí y se pasa al almacén la próxima vez: ver recuperar.ts.
 */
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { AlmacenDeProgreso, ClaseDeMarca, Marca } from './progreso.ts';

/** Una marca que se ha borrado. */
export interface Quitada {
  readonly clase: ClaseDeMarca;
  readonly elemento: Elemento;
  readonly quitada: true;
}
/** `aCiegas`: es una respuesta escrita sin haber podido leer la de otros días. */
export type Apunte = (Marca | Quitada) & { readonly aCiegas?: true };

/** Hay como mucho un apunte de cada clase por elemento: el último. */
export interface Diario {
  /** Si el navegador deja escribir en él. */
  readonly sirve: () => boolean;
  /** Lo deja escrito antes de volver. Falso si el navegador no deja. */
  readonly apuntar: (apunte: Apunte) => boolean;
  /** Lo borra, si en su lugar no se ha apuntado otra cosa. */
  readonly tachar: (apunte: Apunte) => void;
  /** Lo que sigue sin tachar, sin comprobar: puede venir de otra versión del libro. */
  readonly pendientes: () => readonly unknown[];
  readonly vaciar: () => void;
}

export interface AlmacenQueDura extends AlmacenDeProgreso {
  /** Si lo guardado seguirá ahí en la próxima visita. */
  readonly persistente: () => Promise<boolean>;
}

export interface Piezas {
  readonly diario: Diario;
  /** Trae el almacén, con lo que quedó pendiente ya dentro. Se llama una vez, y no puede fallar. */
  readonly abrir: () => Promise<AlmacenQueDura>;
  /** Se cumple cuando la página ya no tiene prisa. Lo guardado no se lee antes. */
  readonly alRato: Promise<unknown>;
  /** Algo se va a perder al salir de la página: no lo tienen ni el almacén ni el diario. */
  readonly alPerderse: (marca: Marca) => void;
}

export function crearAlmacenConDiario({ diario, abrir, alRato, alPerderse }: Piezas): AlmacenDeProgreso {
  let abierto: Promise<AlmacenQueDura> | null = null;
  /** El almacén no ha dejado leer lo de otros días. */
  let ciego = false;
  const traer = (): Promise<AlmacenQueDura> =>
    (abierto ??= abrir().then(async (almacen) => {
      ciego = !(await almacen.completo());
      return almacen;
    }));
  /** El último apunte de cada marca. Dos iguales con otro en medio no son el mismo. */
  const ultimos = new Map<string, Apunte>();

  /** Apunta, y dice si queda guardado en algún sitio cuando el almacén termina. */
  async function hacer(
    cambio: Marca | Quitada,
    operacion: (almacen: AlmacenQueDura) => Promise<void>,
  ): Promise<boolean> {
    // Un objeto nuevo cada vez: quien llama puede guardar dos veces el mismo.
    const apunte: Apunte = ciego && cambio.clase === 'nota' ? { ...cambio, aCiegas: true } : { ...cambio };
    const clave = `${apunte.clase} ${apunte.elemento}`;
    ultimos.set(clave, apunte);
    const apuntado = diario.apuntar(apunte);
    const almacen = await traer();
    // Mientras se abría ha llegado otro, que es el que vale. Al abrirse, el almacén ya ha tomado del diario el último, y
    // escribir encima uno viejo lo perdería si la página se cierra antes de que le toque otra vez.
    if (ultimos.get(clave) !== apunte) return true;
    await operacion(almacen);
    if (!(await almacen.persistente())) return apuntado;
    if (ultimos.get(clave) === apunte) diario.tachar(apunte);
    return true;
  }

  return {
    todas: async () => {
      await alRato;
      return (await traer()).todas();
    },
    guardar: async (marca) => {
      if (!(await hacer(marca, (almacen) => almacen.guardar(marca)))) alPerderse(marca);
    },
    quitar: async (clase, elemento) => {
      await hacer({ clase, elemento, quitada: true }, (almacen) => almacen.quitar(clase, elemento));
    },
    vaciar: async () => {
      diario.vaciar();
      await (await traer()).vaciar();
    },
    // Si ni el diario deja escribir, el navegador lo tiene todo cerrado y no hay nada guardado que leer.
    completo: async () => (await traer()).completo().then((si) => si || !diario.sirve()),
  };
}
