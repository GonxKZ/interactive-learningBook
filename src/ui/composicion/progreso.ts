/**
 * Conecta en el navegador el almacén de progreso con lo que lo usa. Va en todas las páginas, porque lo pone
 * `integraciones/progreso.ts` y no cada una.
 *
 * IndexedDB y su biblioteca se descargan cuando hay algo que guardar o cuando la página ya no tiene prisa.
 */
import { crearAlmacenConDiario } from '#aplicacion/progreso/diario.ts';
import type { AlmacenQueDura } from '#aplicacion/progreso/diario.ts';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import { crearDiario } from '#infra/navegador/diario.ts';
import { avisarDeQueNoSeGuarda } from '#ui/armazon/aviso.ts';
import { conectarProgreso } from '#ui/armazon/progreso.ts';

/** Lo que se espera, como mucho, a que la página descanse. */
const PRISA = 2000;

const diario = crearDiario(() => localStorage);

async function abrir(): Promise<AlmacenQueDura> {
  try {
    const { abrirProgreso } = await import('#infra/navegador/progreso.ts');
    return await abrirProgreso(diario);
  } catch {
    // No ha llegado: sin conexión, por ejemplo. Lo apuntado en el diario pasará al almacén otro día.
    return { ...crearAlmacenEnMemoria(), persistente: () => Promise.resolve(false) };
  }
}

const alRato = new Promise<void>((listo) => {
  const seguir = (): void => {
    listo();
  };
  // Safari no lo tiene.
  if ('requestIdleCallback' in window) window.requestIdleCallback(seguir, { timeout: PRISA });
  else setTimeout(seguir, PRISA / 10);
});

conectarProgreso(crearAlmacenConDiario({ diario, abrir, alRato, alPerderse: avisarDeQueNoSeGuarda }));
