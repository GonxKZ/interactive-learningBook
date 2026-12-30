/** En qué pasos y en qué ventanas sale a medias una fila de letreros, con lo que puede crecer cada uno, y por qué. */
import { readdirSync, existsSync, appendFileSync, writeFileSync } from 'node:fs';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import { altoDeLetra, daLaCara, LEGIBLE, letrerosDe } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano } from '#dominio/libro/recorrido.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { cuantoCrece, impresosDe, sinSitioEn, POR_QUE, PRUEBA } from '#dominio/libro/crecer.ts';
import { quienTapa } from '#dominio/libro/llamadas.ts';
import { tintaDe } from '#dominio/grabado/tinta.ts';
import { cuerposDe } from '#dominio/grabado/cuerpos.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
const salida = process.argv[2] ?? '/dev/stdout';
const [parte, partes] = (process.argv[3] ?? '0/1').split('/').map(Number) as [number, number];
const solo = process.argv[4]?.split(',');
const raiz = new URL('../contenido/laminas/', import.meta.url);
const ids = readdirSync(raiz).toSorted().filter((id) => existsSync(new URL(`${id}/montaje.ts`, raiz)) && !existsSync(new URL(`${id}/guion.ts`, raiz)) && (solo === undefined || solo.includes(id))).filter((_, i) => i % partes === parte);
writeFileSync(salida, '');
const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const largo = (a: V3) => Math.hypot(...a);
const VENTANAS = [
  ['1280', 'ancho', 925, 301], ['1366', 'ancho', 994, 324], ['1536', 'ancho', 1132, 369], ['1440', 'ancho', 1176, 383], ['1920', 'ancho', 1440, 469],
  ['820', 'estrecho', 543, 516], ['390', 'estrecho', 340, 323], ['360', 'estrecho', 310, 295], ['320', 'estrecho', 270, 257],
] as const;
const dichos = (s: Solido) => impresosDe(s).some(({ texto }) => texto.trim() !== '');
const memo = new WeakMap<readonly Solido[], any[]>();
/** Los letreros de un montaje, con la fila en la que está cada uno. */
function filasDe(solidos: readonly Solido[]): any[] {
  const ya = memo.get(solidos); if (ya !== undefined) return ya;
  const letras: any[] = solidos.filter(dichos).flatMap((solido) => {
    const cuales = cuerposDe(solido).flatMap(({ letras }) => letras).filter(({ impreso }) => impreso.texto.trim() !== '').map(({ impreso }) => impresosDe(solido).indexOf(impreso));
    return letrerosDe([solido]).map((uno, i) => ({ ...uno, solido: solido.id, cual: cuales[i], cuerpo: largo(uno.abajo) * 2 }));
  });
  const padre = letras.map((_, i) => i);
  const raizDe = (i: number): number => { let r = i; while (padre[r] !== r) r = padre[r]!; while (padre[i] !== r) { const s = padre[i]!; padre[i] = r; i = s; } return r; };
  for (let i = 0; i < letras.length; i += 1) {
    const a = letras[i]!; const la = largo(a.derecha); if (la === 0) continue;
    const der: V3 = [a.derecha[0] / la, a.derecha[1] / la, a.derecha[2] / la]; const lh = largo(a.abajo); const aba: V3 = [a.abajo[0] / lh, a.abajo[1] / lh, a.abajo[2] / lh];
    for (let j = i + 1; j < letras.length; j += 1) {
      const b = letras[j]!;
      if (Math.abs(a.cuerpo - b.cuerpo) > a.cuerpo * 0.01 || punto(a.normal, b.normal) < 0.999) continue;
      const d: V3 = [b.centro[0] - a.centro[0], b.centro[1] - a.centro[1], b.centro[2] - a.centro[2]];
      const lb = largo(b.derecha); if (lb === 0) continue;
      if (Math.abs(punto(a.normal, d)) > a.cuerpo * 0.3) continue;
      const [x, z] = [punto(d, der), punto(d, aba)];
      const columna = Math.abs(z) > a.cuerpo * 0.5 && Math.abs(z) <= a.cuerpo * 3 && (Math.abs(x) < a.cuerpo * 0.2 || Math.abs(x - lb + la) < a.cuerpo * 0.2 || Math.abs(x + lb - la) < a.cuerpo * 0.2);
      const fila = Math.abs(z) < a.cuerpo * 0.15 && Math.abs(x) - la - lb < a.cuerpo * 3;
      if (columna || fila) padre[raizDe(i)] = raizDe(j);
    }
  }
  const todas = letras.map((uno, i) => ({ ...uno, fila: raizDe(i) }));
  memo.set(solidos, todas); return todas;
}
for (const id of ids) {
  const t0 = performance.now();
  try {
    const lamina = (await import(new URL(`${id}/lamina.ts`, raiz).href)).default;
    const dibujo = leerMontaje(await import(new URL(`${id}/montaje.ts`, raiz).href), lamina.recorridos);
    if (dibujo === null) continue;
    POR_QUE.clear();
    const montajes = [dibujo.enReposo, ...lamina.recorridos.flatMap((r: any) => r.pasos.map((_: any, i: number) => dibujo.enElPaso(r.id, i)))];
    const otras: Record<string, any> = {};
    for (const [nombre, aire, hilos, encima] of [['a08caja', 0.08, false, true], ['a08', 0.08, true, true], ['a02', 0.02, true, true], ['a04sin', 0.04, true, false]] as const) { Object.assign(PRUEBA, { aire, hilos, encima }); otras[nombre] = sinSitioEn(montajes); }
    Object.assign(PRUEBA, { aire: 0.04, hilos: true, encima: true });
    POR_QUE.clear();
    const t00 = performance.now();
    const sin = sinSitioEn(montajes);
    const t1 = performance.now();
    const { casos, paradas: hilo, reposo } = planoDe(lamina, dibujo) as any;
    const t2 = performance.now();
    const juntos = new Map<string, any>();
    let crecidos = 0; const tapados: string[] = [];
    for (const [ventana, tamano, ancho, alto] of VENTANAS) {
      const pasos = [
        { caso: 'papel', numero: 0, solidos: niveles(dibujo.enReposo)[0]?.solidos ?? [], pose: reposo[tamano] },
        ...Object.entries({ 'el hilo': hilo, ...casos }).flatMap(([caso, paradas]) =>
          aSuTamano(paradas as any, tamano, alto / PAPELES[tamano].alto).flatMap(({ nivel, pose }: any, i: number) => {
            const { solidos = [] } = niveles(caso === 'el hilo' ? dibujo.enReposo : dibujo.enElPaso(caso, i))[nivel] ?? {};
            return pose === undefined ? [] : [{ caso, numero: i + 1, solidos, pose }];
          }))];
      for (const { caso, numero, solidos, pose } of pasos) {
        const mirada = miradaDe(camaraDeEstampa(caso === 'papel' ? pose : conPasoAdelante(pose), ancho, alto));
        const tapa = quienTapa(solidos, mirada.ojo);
        const vistas = filasDe(solidos).filter((uno) => daLaCara(uno, mirada)).filter((uno) => { const p = mirada.proyector(uno.centro); return p.fondo > 0 && p.x > 0 && p.y > 0 && p.x < ancho && p.y < alto; });
        // Lo que tapa a los que crecen, mirado desde donde se mira.
        for (const u of vistas) {
          const mide = altoDeLetra(u, mirada); const de = LEGIBLE / mide;
          if (de <= 1 || de > cuantoCrece(sin, u.solido, u.cual)) continue;
          const suyo = solidos.find((x: Solido) => x.id === u.solido); if (suyo === undefined) continue;
          const { ancho: a, sube, baja } = tintaDe(u.texto, u.letra);
          const lado = largo(u.derecha); const abajo = largo(u.abajo) * 2; const cuerpoDe = abajo;
          const en = (x: number, z: number, k: number): V3 => [0, 1, 2].map((e) => u.centro[e] + (u.derecha[e] / (lado || 1)) * x * (a / 2) * cuerpoDe * k + ((u.abajo[e] * 2) / (abajo || 1)) * (z * (sube + baja) - sube) * cuerpoDe * k + u.normal[e] * 0.01) as unknown as V3;
          crecidos += 1;
          const nuevos = ([[-1, 0], [1, 0], [1, 1], [-1, 1], [-1, 0.5], [1, 0.5]] as const).filter(([x, z]) => tapa(en(x, z, de), suyo) && !tapa(en(x, z, 1), suyo));
          if (nuevos.length > 0) tapados.push(`${ventana} ${caso} ${numero} ${u.solido} ${u.cual} ${de.toFixed(3)} ${nuevos.map((n) => n.join(',')).join(' ')}`);
        }
        for (const suyas of Map.groupBy(vistas, (u) => u.fila).values()) {
          if (new Set(suyas.map((u) => u.solido)).size < 2) continue;
          const conSuAlto = suyas.map((u) => ({ ...u, mide: altoDeLetra(u, mirada) }));
          const [ven, no] = [conSuAlto.filter(({ mide }) => mide >= LEGIBLE), conSuAlto.filter(({ mide }) => mide < LEGIBLE)];
          if (ven.length === 0 || no.length === 0) continue;
          const falta = no.map((u) => ({ de: LEGIBLE / u.mide, puede: cuantoCrece(sin, u.solido, u.cual), quien: `${u.solido} ${u.cual}` }));
          const cortos = falta.filter(({ de, puede }) => de > puede + 1e-9);
          const conOtras = Object.fromEntries(Object.entries(otras).map(([nombre, suyo]) => [nombre, no.filter((u) => LEGIBLE / u.mide > cuantoCrece(suyo, u.solido, u.cual) + 1e-9).length]));
          const clave = `${caso}|${numero}|${[...new Set(suyas.map((u) => u.solido))].slice(0, 3).join('+')}`;
          const ya = juntos.get(clave) ?? { id, caso, numero, clave, ventanas: [] };
          ya.ventanas.push({ ventana, peor: Math.max(...falta.map(({ de }) => de)), ven: ven.length, no: no.length, ...conOtras, cortos: cortos.slice(0, 4).map(({ de, puede, quien }) => ({ de, puede, quien, porque: [...(POR_QUE.get(quien) ?? [])] })) });
          juntos.set(clave, ya);
        }
      }
    }
    appendFileSync(salida, JSON.stringify({ id, ms: Math.round(performance.now() - t0), crecer: Math.round(t1 - t00), plano: Math.round(t2 - t1), sin: JSON.stringify(sin).length, crecidos, tapados: tapados.length, cuales: tapados.slice(0, 12), filas: [...juntos.values()] }) + '\n');
  } catch (e) { appendFileSync(salida, JSON.stringify({ id, fallo: String((e as Error).stack).slice(0, 400) }) + '\n'); }
}
