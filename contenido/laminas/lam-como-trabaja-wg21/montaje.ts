/**
 * Dónde está la carpeta en cada paso, qué versión lleva y qué se ha votado. Los sólidos están en `mesas.ts`.
 *
 * Las votaciones con números son las que cuenta Stroustrup, menos las de la propuesta sin nombre y la de los cuarenta, que son
 * ejemplos. De las demás no se sabe el recuento, y no se enseña ninguno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { conCamara, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { laMesaEntera } from './mesas.ts';
import type { Carpeta, Estado, Sitio } from './mesas.ts';

const papel =
  (numero: string, pide: string) =>
  (version: number | undefined, esta: Sitio, otro = pide): Carpeta => ({
    numero,
    ...(version !== undefined && { version }),
    pide: otro,
    esta,
  });

const unaIdea = papel('P····', 'tu idea');
const elTurno = papel('P3668', '= default');
const laBiblioteca = papel('P3785', '48 cambios');
const elObjeto = papel('P0847', 'this auto&');
const elComentario = papel('P3856', 'US NB 49');
const losContratos = papel('P2900', 'pre(n > 0)');
const laReflexion = papel('P2996', '^^int');
const lasFibras = papel('P0876', 'fibras');

export const REPOSO: Estado = { carpeta: elTurno(4, 'origen'), edicion: 'C++29', mira: [] };

const CON_LA_NOTA = { edicion: 'C++26', nota: 'comentario 49' } as const;
const EN_LOS_DOS = {
  clang: { version: 18, dice: 'this auto&' },
  gcc: { version: 14, dice: 'this auto&' },
} as const;

export const estadoDelPaso = pasosDe<Estado>({
  'por-los-grupos': [
    { carpeta: unaIdea(0, 'origen'), edicion: 'C++29', mira: ['papel'] },
    { carpeta: unaIdea(1, 'estudio'), edicion: 'C++29', por: 'a-estudio', mira: ['estudio'] },
    {
      carpeta: unaIdea(1, 'ewg'),
      votos: { en: 'ewg', si: 36, no: 4 },
      edicion: 'C++29',
      por: 'de-estudio',
      mira: ['diseno/ewg'],
    },
    { carpeta: unaIdea(2, 'cwg'), edicion: 'C++29', por: 'ewg', mira: ['texto/cwg'] },
    {
      carpeta: unaIdea(2, 'pleno'),
      votos: { en: 'pleno', si: 18, no: 2 },
      edicion: 'C++29',
      por: 'cwg',
      mira: ['pleno'],
    },
    { carpeta: unaIdea(2, 'borrador'), edicion: 'C++29', por: 'entra', mira: ['borrador'] },
    {
      carpeta: unaIdea(2, 'borrador'),
      edicion: 'C++29',
      paises: { si: 15, no: 0 },
      por: 'a-votar',
      mira: ['paises'],
    },
    { carpeta: unaIdea(2, 'borrador'), edicion: 'C++29', por: 'a-programar', mira: ['compilador'] },
  ],
  p0847: [
    { carpeta: elObjeto(0, 'origen', 'X& this'), edicion: 'C++23', mira: ['papel/version'] },
    { carpeta: elObjeto(0, 'ewg', 'this Self&&'), edicion: 'C++23', por: 'directa', mira: ['diseno/ewg'] },
    { carpeta: elObjeto(1, 'origen', '4 formas'), edicion: 'C++23', mira: ['papel'] },
    {
      carpeta: elObjeto(2, 'estudio'),
      estudia: 'EWGI',
      edicion: 'C++23',
      por: 'a-estudio',
      mira: ['estudio'],
    },
    { carpeta: elObjeto(3, 'ewg'), edicion: 'C++23', por: 'de-estudio', mira: ['diseno/ewg'] },
    { carpeta: elObjeto(5, 'compiladores'), edicion: 'C++23', por: 'a-probar', mira: ['compilador'] },
    { carpeta: elObjeto(7, 'cwg'), edicion: 'C++23', por: 'ewg', mira: ['texto/cwg'] },
    { carpeta: elObjeto(7, 'pleno'), edicion: 'C++23', por: 'cwg', mira: ['pleno'] },
    {
      carpeta: elObjeto(7, 'borrador'),
      edicion: 'C++23',
      ...EN_LOS_DOS,
      por: 'a-programar',
      mira: ['compilador'],
    },
  ],
  'dos-papeles': [
    { carpeta: elTurno(3, 'origen'), edicion: 'C++29', mira: ['papel'] },
    { carpeta: elTurno(4, 'cwg'), edicion: 'C++29', por: 'ewg', mira: ['texto/cwg'] },
    {
      carpeta: elTurno(4, 'cwg'),
      otra: laBiblioteca(1, 'lwg'),
      edicion: 'C++29',
      por: 'lewg',
      mira: ['texto/lwg'],
    },
    {
      carpeta: elTurno(4, 'pleno'),
      otra: laBiblioteca(1, 'pleno, al lado'),
      edicion: 'C++29',
      por: 'lwg',
      mira: ['pleno'],
    },
    { carpeta: elTurno(4, 'borrador'), edicion: 'C++29', por: 'entra', mira: ['borrador'] },
    {
      carpeta: elTurno(4, 'borrador'),
      edicion: 'C++29',
      clang: { version: 24, dice: '= default' },
      por: 'a-programar',
      mira: ['compilador'],
    },
  ],
  'comentario-49': [
    { carpeta: elComentario(0, 'origen'), ...CON_LA_NOTA, por: 'a-votar', mira: ['paises'] },
    { carpeta: elComentario(4, 'origen'), ...CON_LA_NOTA, mira: ['papel'] },
    {
      carpeta: elComentario(5, 'lewg'),
      otra: elComentario(5, 'lwg'),
      ...CON_LA_NOTA,
      por: 'directa',
      mira: ['diseno/lewg'],
    },
    { carpeta: elComentario(8, 'lwg'), ...CON_LA_NOTA, por: 'lewg', mira: ['texto/lwg'] },
    { carpeta: elComentario(8, 'pleno'), ...CON_LA_NOTA, por: 'lwg', mira: ['pleno'] },
    { carpeta: elComentario(8, 'borrador'), ...CON_LA_NOTA, por: 'entra', mira: ['borrador'] },
  ],
  consenso: [
    { carpeta: unaIdea(3, 'pleno'), votos: { en: 'pleno', si: 6, no: 4 }, edicion: 'C++29', mira: ['pleno'] },
    { carpeta: unaIdea(4, 'origen'), edicion: 'C++29', mira: ['papel'] },
    { carpeta: unaIdea(4, 'pleno'), votos: { en: 'pleno', si: 8, no: 2 }, edicion: 'C++29', mira: ['pleno'] },
    {
      carpeta: unaIdea(4, 'pleno'),
      votos: { en: 'pleno', si: 8, no: 2 },
      edicion: 'C++29',
      paises: { si: 0, no: 2 },
      nota: 'en contra',
      mira: ['paises'],
    },
  ],
  'cuarenta-votos': [
    {
      carpeta: unaIdea(1, 'ewg'),
      votos: { en: 'ewg', si: 40, no: 10 },
      edicion: 'C++29',
      mira: ['diseno/ewg'],
    },
    {
      carpeta: unaIdea(2, 'pleno'),
      votos: { en: 'pleno', si: 1, no: 10 },
      edicion: 'C++29',
      mira: ['pleno'],
    },
    {
      carpeta: unaIdea(2, 'pleno'),
      votos: { en: 'pleno', si: 1, no: 10 },
      edicion: 'C++29',
      paises: { si: 1, no: 8 },
      mira: ['paises'],
    },
  ],
  conceptos: [
    { carpeta: papel('N4377', 'Sortable&')(undefined, 'ewg'), edicion: 'C++17', mira: ['diseno/ewg'] },
    {
      carpeta: papel('N4377', 'Sortable&')(undefined, 'pleno'),
      votos: { en: 'pleno', si: 25, no: 31 },
      edicion: 'C++17',
      mira: ['pleno'],
    },
    {
      carpeta: papel('P0734', 'requires')(0, 'borrador'),
      edicion: 'C++20',
      por: 'entra',
      mira: ['borrador'],
    },
    {
      carpeta: papel('P1079', 'template')(0, 'ewg'),
      otra: papel('P0745', 'otra forma')(0, 'lewg'),
      edicion: 'C++20',
      mira: ['diseno/ewg'],
    },
    { carpeta: papel('P1141', 'C auto& x')(2, 'ewg'), edicion: 'C++20', mira: ['diseno/ewg'] },
    {
      carpeta: papel('P1141', 'C auto& x')(2, 'pleno'),
      votos: { en: 'pleno', si: 79, no: 0 },
      edicion: 'C++20',
      paises: { si: 15, no: 0 },
      mira: ['pleno'],
    },
    {
      carpeta: papel('P1141', 'C auto& x')(2, 'borrador'),
      edicion: 'C++20',
      clang: { version: 10, dice: 'requires' },
      gcc: { version: 10, dice: 'requires' },
      por: 'a-programar',
      mira: ['compilador'],
    },
  ],
  contratos: [
    {
      carpeta: papel('P0542', '[[expects]]')(undefined, 'borrador'),
      edicion: 'C++20',
      por: 'entra',
      mira: ['borrador'],
    },
    {
      carpeta: papel('P0542', '[[expects]]')(undefined, 'borrador'),
      otra: papel('P····', 'y docenas')(undefined, 'ewg'),
      edicion: 'C++20',
      mira: ['diseno/ewg'],
    },
    { carpeta: papel('P1823', 'quitarlos')(0, 'pleno'), edicion: 'C++20', mira: ['pleno'] },
    {
      carpeta: losContratos(0, 'estudio', 'contratos'),
      estudia: 'SG21',
      edicion: 'C++26',
      mira: ['estudio'],
    },
    { carpeta: losContratos(2, 'origen'), estudia: 'SG21', edicion: 'C++26', mira: ['papel'] },
    { carpeta: losContratos(14, 'pleno'), estudia: 'SG21', edicion: 'C++26', mira: ['pleno'] },
    {
      carpeta: losContratos(14, 'borrador'),
      estudia: 'SG21',
      edicion: 'C++26',
      gcc: { version: 16, dice: 'pre(n > 0)' },
      por: 'a-programar',
      mira: ['compilador'],
    },
  ],
  reflexion: [
    { carpeta: laReflexion(0, 'estudio', '^int'), edicion: 'C++26', por: 'a-estudio', mira: ['estudio/sg7'] },
    {
      carpeta: laReflexion(0, 'estudio', '^int'),
      edicion: 'C++26',
      clang: { dice: '^(int n) {…}' },
      mira: ['compilador/clang'],
    },
    { carpeta: laReflexion(8, 'ewg'), edicion: 'C++26', por: 'de-estudio', mira: ['diseno/ewg'] },
    {
      carpeta: laReflexion(13, 'cwg'),
      otra: laReflexion(13, 'lwg'),
      edicion: 'C++26',
      por: 'ewg',
      mira: ['texto'],
    },
    { carpeta: laReflexion(13, 'borrador'), edicion: 'C++26', por: 'entra', mira: ['borrador'] },
    {
      carpeta: laReflexion(13, 'borrador'),
      edicion: 'C++26',
      gcc: { version: 16, dice: '^^int' },
      por: 'a-programar',
      mira: ['compilador'],
    },
  ],
  'sin-votar': [
    { carpeta: lasFibras(24, 'origen'), edicion: 'C++29', mira: ['papel/version'] },
    { carpeta: lasFibras(24, 'cwg'), otra: lasFibras(24, 'lwg'), edicion: 'C++29', mira: ['texto'] },
    {
      carpeta: lasFibras(24, 'cwg'),
      otra: lasFibras(24, 'lwg'),
      edicion: 'C++29',
      por: 'cwg',
      mira: ['pleno'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(laMesaEntera(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: laMesaEntera(estado) });
