import { describe, expect, it } from 'vitest';
import { hallazgo } from '#aplicacion/busqueda/_pruebas/hallazgos.ts';
import type { Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import type { Orden } from '#aplicacion/busqueda/ordenes.ts';
import { pintarRenglon } from './renglones.ts';

const pintar = (uno: Hallazgo): string =>
  pintarRenglon({ tipo: 'hallazgo', clave: uno.elemento, hallazgo: uno }, '/');
/** Lo que se lee, con cada trozo separado. */
const leer = (html: string): string =>
  html
    .replace(/<[^>]+>/gu, '|')
    .split('|')
    .filter((trozo) => trozo.trim() !== '')
    .join('|');

describe('el renglón de un resultado', () => {
  it('es un enlace a su sitio exacto, con lo que coincide marcado y su lugar al final', () => {
    const html = pintar(
      hallazgo('seccion:tlb#dentro', {
        titulo: 'La TLB por dentro',
        contexto: '2·9 Una caché para las traducciones',
        extracto: [
          { texto: 'La ', coincide: false },
          { texto: 'TLB', coincide: true },
          { texto: ' por dentro', coincide: false },
        ],
      }),
    );
    expect(html).toContain('href="/libro/tlb/#dentro"');
    expect(html).toContain('La <mark>TLB</mark> por dentro');
    expect(leer(html)).toBe('La |TLB| por dentro|2·9|Una caché para las traducciones');
  });

  it('si coincide el otro nombre que ya se enseña, se marca ahí y no se repite', () => {
    const html = pintar(
      hallazgo('termino:linea-de-cache', {
        titulo: 'línea de caché',
        contexto: 'Término, en inglés cache line',
        coincidencia: 'otro-nombre',
        extracto: [
          { texto: 'cache', coincide: true },
          { texto: ' line', coincide: false },
        ],
      }),
    );
    expect(leer(html)).toBe('línea de caché|término|cache| line');
  });

  it('y si no, se dice por qué se ha encontrado', () => {
    const con = (coincidencia: Hallazgo['coincidencia'], texto: string, contexto = 'Capítulo 2·9'): string =>
      leer(
        pintar(
          hallazgo('capitulo:tlb', {
            titulo: 'Una caché',
            contexto,
            coincidencia,
            extracto: [{ texto, coincide: true }],
          }),
        ),
      );
    expect(con('otro-nombre', '2·9')).toBe('Una caché|2·9');
    expect(con('otro-nombre', 'lab03')).toBe('Una caché|2·9|también, |lab03');
    expect(con('explica', 'TLB')).toBe('Una caché|2·9|explica |TLB');
    expect(con('datos', '1961')).toBe('Una caché|2·9|1961');
    expect(con('texto', 'cuatro niveles', 'La paginación')).toBe(
      'Una caché|capítulo|La paginación|cuatro niveles',
    );
  });

  it('lo que venga escrito no puede colar etiquetas', () => {
    const html = pintar(hallazgo('termino:vector', { titulo: 'vector<int> & "c"', contexto: '<img src=x>' }));
    expect(html).toContain('vector&lt;int&gt; &amp; &quot;c&quot;');
    expect(html).not.toContain('<img');
  });

  it('entre trozo y trozo hay un espacio, para quien lo oye', () => {
    const [, lugar = ''] = pintar(hallazgo('capitulo:tlb', { contexto: 'Capítulo 2·9' })).split(
      'renglon__puntos',
    );
    expect(lugar).toMatch(/<\/span> <span class="renglon__lugar">2·9<\/span>/u);
  });
});

describe('los demás renglones', () => {
  it('una orden dice lo que hace, sobre qué y con qué tecla', () => {
    const orden: Orden = {
      id: 'siguiente',
      titulo: 'Ir al capítulo siguiente',
      detalle: 'La TLB',
      tecla: 'S',
      otras: ['adelante'],
    };
    const html = pintarRenglon({ tipo: 'orden', clave: 'orden:siguiente', orden }, '/');
    expect(leer(html)).toBe('Ir al capítulo siguiente|S|La TLB');
    expect(html).not.toContain('href');
    const sola = { ...orden, detalle: '', tecla: null };
    expect(leer(pintarRenglon({ tipo: 'orden', clave: 'orden:x', orden: sola }, '/'))).toBe(
      'Ir al capítulo siguiente',
    );
  });

  it('ver más dice de qué', () => {
    expect(leer(pintarRenglon({ tipo: 'mas', clave: 'mas:laminas', cajon: 'laminas' }, '/'))).toBe(
      'Buscar solo en las láminas',
    );
  });
});
