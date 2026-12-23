/**
 * Un almacén de juguete que sobrevive a una recarga, en el sitio del que conecta la página de lectura.
 * Se añade al final de una página de muestra; lo guardado se mira con `marcasGuardadas`.
 */
import type { Page } from '@playwright/test';

export const ALMACEN_DE_JUGUETE = `<script type="module">
  import { conectarProgreso } from '#ui/armazon/progreso.ts';
  const leer = () => JSON.parse(sessionStorage.getItem('marcas') ?? '[]');
  const escribir = (marcas) => sessionStorage.setItem('marcas', JSON.stringify(marcas));
  const otras = (marcas, clase, elemento) =>
    marcas.filter((una) => una.clase !== clase || una.elemento !== elemento);
  conectarProgreso({
    todas: async () => leer(),
    guardar: async (marca) => escribir([...otras(leer(), marca.clase, marca.elemento), marca]),
    quitar: async (clase, elemento) => escribir(otras(leer(), clase, elemento)),
    vaciar: async () => escribir([]),
    completo: async () => true,
  });
</script>`;

export const marcasGuardadas = (pagina: Page): Promise<string | null> =>
  pagina.evaluate(() => sessionStorage.getItem('marcas'));
