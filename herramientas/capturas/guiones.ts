/** Qué enseña cada imagen de la documentación: qué página se abre, qué se toca y cuánto se queda. */
import type { Camara, Ventana } from './camara.ts';

export interface Guion {
  /** Cómo se llama el archivo que sale en `docs/imagenes/`. */
  readonly id: string;
  readonly ruta: string;
  readonly ventana: Ventana;
  readonly ancho: number;
  readonly hacer: (camara: Camara) => Promise<void>;
}

const ABIERTO: Ventana = { ancho: 1440, alto: 900 };
const MEMORIA = '#lam-organizacion-de-la-dram';

/** Encima del primer chip, en el grabado de la lámina. */
const EN_UN_CHIP = [0.248, 0.551] as const;

/** Se pasa la hoja, el módulo de memoria se levanta del papel, se abre y se baja hasta un condensador. */
const memoria: Guion = {
  id: 'memoria',
  ruta: '/libro/dram/#lam-celda-dram',
  ventana: ABIERTO,
  ancho: 1200,
  hacer: async ({ pagina, rodar, posar, tocar }) => {
    const lamina = pagina.locator(MEMORIA);
    const palabra = (cual: string) => lamina.getByText(cual, { exact: true }).first();
    await posar(900);
    await pagina.keyboard.press('ArrowRight');
    await rodar(760);
    await posar(900);
    await tocar(lamina.locator('svg.estampa').first(), EN_UN_CHIP);
    await rodar(1080);
    await posar(1200);
    await tocar(palabra('Banco'));
    await rodar(520);
    await posar(1200);
    await tocar(palabra('Condensador'));
    await rodar(2200);
    await posar(2600);
  },
};

/** Lo mismo sin que nada se mueva, para quien ha pedido que las cosas no se muevan. */
const memoriaQuieta: Guion = {
  id: 'memoria-quieta',
  ruta: `/libro/dram/${MEMORIA}`,
  ventana: ABIERTO,
  ancho: 1200,
  hacer: async ({ pagina, esperar }) => {
    const caja = await pagina.locator(`${MEMORIA} svg.estampa`).first().boundingBox();
    if (caja === null) throw new Error('El grabado no se ve');
    await pagina.mouse.click(caja.x + caja.width * EN_UN_CHIP[0], caja.y + caja.height * EN_UN_CHIP[1]);
    await esperar(1400);
    await esperar(1600);
  },
};

export const GUIONES: readonly Guion[] = [memoria, memoriaQuieta];
