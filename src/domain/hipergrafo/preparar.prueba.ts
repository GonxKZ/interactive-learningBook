import { describe, expect, it } from 'vitest';
import { CORRECCIONES } from './_pruebas/correcciones.ts';
import { conCarpeta, conHito, conObra, DATOS, HITO_ABIERTO } from './_pruebas/datos.ts';
import { prepararBiblioteca } from './preparar.ts';
import type { BibliotecaPreparada, Correcciones } from './preparar.ts';

function preparada(datos = DATOS, correcciones: Correcciones = CORRECCIONES): BibliotecaPreparada {
  const resultado = prepararBiblioteca(datos, correcciones);
  if (!resultado.ok) throw new Error(resultado.problemas.join('\n'));
  return resultado.valor;
}

const problemas = (datos = DATOS, correcciones: Correcciones = CORRECCIONES): readonly string[] => {
  const resultado = prepararBiblioteca(datos, correcciones);
  return resultado.ok ? [] : resultado.problemas;
};

describe('preparar la biblioteca', () => {
  it('traduce cada obra y cada elemento del grafo de unos datos coherentes', () => {
    const { recursos, hipergrafo, correcciones, sinFicha } = preparada();
    expect([...recursos.keys()]).toEqual(DATOS.obras.map((obra) => obra.id));
    expect(hipergrafo.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-2026-origen']);
    expect(hipergrafo.aristas.map((arista) => arista.id)).toEqual(['e-001', 'e-002']);
    expect(hipergrafo.carpetas).toHaveLength(3);
    expect(correcciones.size).toBe(0);
    expect(sinFicha).toEqual(DATOS.obras.map((obra) => obra.id));
  });

  it('corrige los textos antes de traducirlos y anota lo corregido', () => {
    const { hipergrafo, correcciones } = preparada(DATOS, {
      ...CORRECCIONES,
      grafo: [
        {
          id: 'ms-1990-abierto',
          campo: 'title',
          clase: 'errata',
          dice: HITO_ABIERTO.title,
          debeDecir: 'Los libros abiertos',
          motivo: 'Faltaba el artículo.',
          fuentes: [],
        },
      ],
    });
    expect(hipergrafo.hitos[0]?.titulo).toBe('Los libros abiertos');
    expect(correcciones.get('ms-1990-abierto')?.[0]?.decia).toBe(HITO_ABIERTO.title);
  });

  it('corrige el catálogo antes de traducirlo y anota lo corregido con lo del grafo', () => {
    const comun = { motivo: 'Lo dice el documento.', prueba: 'Página 1.' } as const;
    const { recursos, correcciones } = preparada(DATOS, {
      ...CORRECCIONES,
      catalogo: [
        { ...comun, id: 'libro-abierto', campo: 'title', dice: 'Un libro abierto', debeDecir: 'Otro título' },
        {
          ...comun,
          id: 'libro-abierto',
          campo: 'license_family',
          dice: 'Creative Commons BY',
          debeDecir: 'Proprietary / Copyrighted (Official Free or Reference)',
        },
        {
          ...comun,
          id: 'norma-c',
          campo: 'local_path',
          dice: '07_c_y_cpp_estandares_y_modelo_de_objetos/normas/n1570.pdf',
          debeDecir: null,
        },
      ],
    });
    expect(recursos.get('libro-abierto')?.titulo).toBe('Otro título');
    expect(recursos.get('libro-abierto')?.acceso).toBe('copia-autorizada');
    expect(recursos.get('libro-abierto-copia')?.familiaDeLicencia).toBe(
      'Proprietary / Copyrighted (Official Free or Reference)',
    );
    expect(recursos.get('norma-c')?.archivo).toBeNull();
    expect(correcciones.get('libro-abierto')?.map((c) => c.campo)).toEqual(['titulo', 'familiaDeLicencia']);
    expect(correcciones.get('norma-c')?.map((c) => c.campo)).toEqual(['archivo']);
  });

  it('usa la ficha escrita de una obra y deja de contarla como pendiente', () => {
    const { recursos, sinFicha } = preparada(DATOS, {
      ...CORRECCIONES,
      fichas: [{ id: 'parcial-y', carpeta: '01', resumen: 'Un resumen.', porQueImporta: 'Importa.' }],
    });
    expect(recursos.get('parcial-y')?.resumen).toBe('Un resumen.');
    expect(sinFicha).not.toContain('parcial-y');
  });

  it('reúne los problemas de cada paso, en este orden: obras, integridad, textos, fichas del catálogo, grafo, catálogo y vista', () => {
    const rotos = {
      ...conObra('parcial-y', { verified: false, web_ready_summary: 'Lo cuenta norma-c.' }),
      hitos: conHito('ms-1990-abierto', { resource_ids: ['libro-abierto', 'no-existe'] }).hitos,
      carpetas: conCarpeta('01_fundamentos_calculo_y_maquina', { prompt_blocks: ['Z'] }).carpetas,
    };
    const tablas: Correcciones = {
      ...CORRECCIONES,
      accesos: new Map([...CORRECCIONES.accesos, ['no-existe', { acceso: 'propuesta', motivo: 'No.' }]]),
      ortografia: new Map([['ms-0000-nada', new Map([['era', 'Época']])]]),
      catalogo: [
        { id: 'comercial-x', campo: 'year', dice: 1999, debeDecir: 2000, motivo: 'No.', prueba: 'Nada.' },
        { id: 'norma-c', campo: 'year', dice: 2011, debeDecir: 2001, motivo: 'No.', prueba: 'Nada.' },
      ],
    };
    expect(problemas(rotos, tablas)).toEqual([
      '«parcial-y»: el catálogo no la da por verificada.',
      '«ms-1990-abierto»: resource_ids nombra «no-existe», que no existe.',
      'La ortografía corrige «ms-0000-nada», que no está en el grafo.',
      'La corrección de «comercial-x».year ya no corresponde: el catálogo dice «2020».',
      'Tras corregirla, «norma-c» es de 2001 y se publicó por primera vez en 2011.',
      '«01_fundamentos_calculo_y_maquina»: prompt_blocks nombra «Z», que no es un bloque del encargo.',
      'La tabla de accesos nombra «no-existe», que no está en el catálogo.',
      '«parcial-y».resumen enseña al lector el identificador «norma-c».',
    ]);
  });
});
