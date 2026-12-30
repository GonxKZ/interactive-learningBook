/**
 * Al pedir un módulo con `import()`, Vite añade antes un `<link rel="modulepreload">` por cada uno de los que necesita. Con
 * el capítulo ya abierto sale caro: al entrar un enlace, Chrome puede dar por nuevas todas las letras y colocar el capítulo
 * entero otra vez, unos 270 ms en «RAII». Sin ellos, el navegador encuentra esos módulos al leer el primero. Las hojas de
 * estilo de un módulo sí se enlazan, porque hacen falta.
 */
import type { AstroIntegration } from 'astro';

export const modulos = (): AstroIntegration => ({
  name: 'estratos:modulos',
  hooks: {
    'astro:config:setup': ({ updateConfig }) => {
      updateConfig({
        vite: {
          plugins: [
            {
              name: 'estratos:sin-adelantar-modulos',
              // Para el navegador y nada más: lo que pone la configuración de Vite en `build`, Astro lo pisa.
              configEnvironment: (nombre) =>
                nombre === 'client' ? { build: { modulePreload: false } } : undefined,
            },
          ],
        },
      });
    },
  },
});
