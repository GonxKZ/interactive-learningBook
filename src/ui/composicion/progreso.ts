/**
 * Conecta en el navegador el almacén de progreso con lo que lo usa. Va en todas las páginas, porque lo pone
 * `integraciones/progreso.ts` y no cada una.
 *
 * IndexedDB y su biblioteca se descargan cuando hay algo que guardar o cuando la página ya no tiene prisa.
 */
import { crearAlmacenConDiario } from '#aplicacion/progreso/diario.ts';
import type { AlmacenQueDura } from '#aplicacion/progreso/diario.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import type { Marca } from '#aplicacion/progreso/progreso.ts';
import { cansarse } from '#aplicacion/progreso/paciencia.ts';
import { recuperar } from '#aplicacion/progreso/recuperar.ts';
import { crearDiario } from '#infra/navegador/diario.ts';
import { avisarDeQueNoSeGuarda } from '#ui/armazon/aviso.ts';
import { conectarProgreso } from '#ui/armazon/progreso.ts';

/** Lo que se espera, como mucho, a que la página descanse. */
const PRISA = 2000;
/** Lo que se espera al almacén con la página libre, en milisegundos. Mientras tanto no se puede contestar un ejercicio. */
const PACIENCIA = 6000;

const diario = crearDiario(() => localStorage);

const esperar = (ms: number): Promise<void> =>
  new Promise((listo) => {
    setTimeout(listo, ms);
  });

async function abrir(): Promise<AlmacenQueDura> {
  let seEspera = true;
  const traer = async (): Promise<AlmacenQueDura> => {
    const { abrirProgreso } = await import('#infra/navegador/progreso.ts');
    return abrirProgreso(diario, () => seEspera);
  };
  try {
    return await Promise.race([traer(), cansarse(PACIENCIA, esperar)]);
  } catch {
    // No llega o no contesta: sin conexión, por ejemplo. Se trabaja con lo que haya en el diario, y otro día
    // pasará al almacén. Lo que hubiera en él no se sabe.
    seEspera = false;
    const no = (): Promise<boolean> => Promise.resolve(false);
    const suplente = { ...crearAlmacenEnMemoria(), persistente: no, completo: no };
    await recuperar(suplente, diario);
    return suplente;
  }
}

/** La página por la que se va y lo leído se guardan solos: por eso no se interrumpe a quien lee. */
function avisar({ clase }: Marca): void {
  if (clase !== 'posicion' && clase !== 'leido') avisarDeQueNoSeGuarda();
}

const alRato = new Promise<void>((listo) => {
  const seguir = (): void => {
    listo();
  };
  // Safari no lo tiene.
  if ('requestIdleCallback' in window) window.requestIdleCallback(seguir, { timeout: PRISA });
  else setTimeout(seguir, PRISA / 10);
});

conectarProgreso(crearAlmacenConDiario({ diario, abrir, alRato, alPerderse: avisar }));
