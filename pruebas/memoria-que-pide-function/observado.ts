/** Lo que hacen de verdad GCC y Clang con cada lambda, y cómo se les pregunta. */
import { z } from 'zod';
import {
  CAPTURAS,
  DATOS,
  escribirCaptura,
  letraDe,
} from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';
import type { Captura } from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';

/** Todas las listas de hasta tres capturas, también la vacía. */
export const LISTAS: readonly (readonly Captura[])[] = [1, 2, 3].reduce<readonly (readonly Captura[])[]>(
  (cortas) => [
    [],
    ...cortas.flatMap((lista) => CAPTURAS.map((captura): readonly Captura[] => [captura, ...lista])),
  ],
  [[]],
);

/** Una fila por lista: lo que mide la lambda y lo que pide cada caja. `null` si no se puede guardar. */
const esquemaDeFila = z.tuple([z.int(), z.int().nullable(), z.int()]);

export const esquemaDeGrabacion = z.strictObject({
  fecha: z.iso.date(),
  compiladores: z.array(z.strictObject({ nombre: z.string(), filas: z.array(esquemaDeFila) })).min(2),
});
export type Grabacion = z.infer<typeof esquemaDeGrabacion>;

const DECLARAR: Readonly<Record<Captura, string>> = {
  entero: 'int',
  largo: 'long',
  referencia: 'double',
  texto: 'std::string',
  compartido: 'std::shared_ptr<int>',
  unico: 'std::unique_ptr<int>',
};

const bloqueDe = (capturas: readonly Captura[]): string => {
  const variables = capturas.map((captura, lugar) => `${DECLARAR[captura]} ${letraDe(lugar)}{};`);
  const usos = capturas.map((_, lugar) => `(void)${letraDe(lugar)};`);
  const lista = capturas.map(escribirCaptura).join(', ');
  return `{ ${variables.join(' ')} mirar([${lista}] { ${usos.join(' ')} }); }`;
};

/** Un programa que guarda cada lambda en las dos cajas y cuenta los `new`. */
export const PROGRAMA = `#include <cstdio>
#include <cstdlib>
#include <functional>
#include <memory>
#include <new>
#include <string>
#include <utility>

static int peticiones = 0;
void* operator new(std::size_t cuantos) {
    ++peticiones;
    if (void* p = std::malloc(cuantos)) return p;
    std::abort();
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <typename Caja, typename Lambda>
int pide(Lambda lambda) {
    peticiones = 0;
    Caja caja = std::move(lambda);
    caja();
    return peticiones;
}
template <typename Lambda>
void mirar(Lambda lambda) {
    if constexpr (std::is_copy_constructible_v<Lambda>)
        std::printf("%zu %d ", sizeof lambda, pide<std::function<void()>, Lambda>(lambda));
    else
        std::printf("%zu null ", sizeof lambda);
    std::printf("%d\\n", pide<std::move_only_function<void()>, Lambda>(std::move(lambda)));
}

int main() {
${LISTAS.map((lista) => `    ${bloqueDe(lista)}`).join('\n')}
}
`;

export const tiposDe = (capturas: readonly Captura[]): string =>
  capturas.map((captura) => DATOS[captura].tipo).join(', ') || 'nada';
