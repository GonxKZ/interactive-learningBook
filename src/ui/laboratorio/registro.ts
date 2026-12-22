/**
 * Todos los laboratorios e instrumentos del sitio, encontrados por la convención de carpetas.
 *
 * Lo importan las páginas y los componentes de Astro al construir, y las pruebas. Una isla del
 * navegador no lo importa nunca: arrastraría todas las mesas, y cada isla carga solo la suya.
 */
import { registrarModulos } from '#aplicacion/laboratorio/registro.ts';
import type { Registro } from '#aplicacion/laboratorio/registro.ts';

export const registro: Registro = registrarModulos({
  portadas: import.meta.glob('/src/domain/laboratorios/*/laboratorio.ts', { eager: true, import: 'default' }),
  mesas: import.meta.glob('/src/domain/laboratorios/*/*/mesa.ts', { eager: true, import: 'default' }),
  instrumentos: import.meta.glob('/src/domain/instrumentos/*/instrumento.ts', {
    eager: true,
    import: 'default',
  }),
});

/** El registro, si todo encaja. Si no, un error con la lista de lo que falla, que detiene la construcción. */
export function registroSinDefectos(): Registro {
  if (registro.defectos.length === 0) return registro;
  throw new Error(`El registro de laboratorios no encaja:\n- ${registro.defectos.join('\n- ')}`);
}
