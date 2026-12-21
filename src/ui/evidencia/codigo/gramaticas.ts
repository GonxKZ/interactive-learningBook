/**
 * Gramáticas que Shiki no trae y el libro necesita.
 *
 * Son gramáticas TextMate, el mismo formato que usa VS Code: expresiones regulares que dan a cada trozo un
 * nombre de ámbito (`keyword`, `support.function`…). El tema `css-variables` ya sabe qué clase de trozo es
 * cada ámbito, así que estas gramáticas se colorean exactamente igual que las que vienen con Shiki.
 *
 * CUDA es C++ con unas pocas palabras más. Se declara como C++ y se le inyectan esas palabras en todos sus
 * ámbitos, salvo en comentarios y cadenas: así `threadIdx` se reconoce también dentro de una función.
 */
import type { CreateShikiHighlighterOptions } from '@astrojs/markdown-remark/shiki';

type Gramatica = NonNullable<CreateShikiHighlighterOptions['langs']>[number];

const palabras = (lista: readonly string[]): string => `\\b(?:${lista.join('|')})\\b`;

const cuda: Gramatica = {
  name: 'cuda',
  displayName: 'CUDA C++',
  scopeName: 'source.cuda',
  embeddedLangs: ['cpp'],
  patterns: [{ include: 'source.cpp' }],
  repository: {},
};

const palabrasDeCuda: Gramatica = {
  name: 'cuda-palabras',
  scopeName: 'source.cuda.palabras',
  injectTo: ['source.cuda'],
  injectionSelector: 'L:source.cuda -comment -string',
  patterns: [
    {
      name: 'storage.modifier.cuda',
      match: palabras([
        '__global__',
        '__device__',
        '__host__',
        '__shared__',
        '__constant__',
        '__managed__',
        '__restrict__',
        '__noinline__',
        '__forceinline__',
        '__launch_bounds__',
        '__grid_constant__',
      ]),
    },
    {
      name: 'support.function.cuda',
      match: palabras([
        '__syncthreads',
        '__syncthreads_count',
        '__syncthreads_and',
        '__syncthreads_or',
        '__syncwarp',
        '__shfl_sync',
        '__shfl_up_sync',
        '__shfl_down_sync',
        '__shfl_xor_sync',
        '__ballot_sync',
        '__any_sync',
        '__all_sync',
        '__activemask',
        '__threadfence',
        '__threadfence_block',
        '__threadfence_system',
        '__ldg',
        'atomicAdd',
        'atomicSub',
        'atomicExch',
        'atomicMin',
        'atomicMax',
        'atomicInc',
        'atomicDec',
        'atomicCAS',
        'atomicAnd',
        'atomicOr',
        'atomicXor',
      ]),
    },
    {
      name: 'support.variable.cuda',
      match: palabras(['threadIdx', 'blockIdx', 'blockDim', 'gridDim', 'warpSize']),
    },
    { name: 'keyword.other.lanzamiento.cuda', match: '<<<|>>>' },
  ],
  repository: {},
};

export const GRAMATICAS_PROPIAS: readonly Gramatica[] = [cuda, palabrasDeCuda];
