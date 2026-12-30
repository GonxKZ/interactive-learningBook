#include <type_traits>

using Fila = int[3];

Fila const notas{4, 6, 8};

static_assert(std::is_same_v<decltype(notas), int const[3]>);
static_assert(std::is_same_v<decltype(&notas[0]), int const*>);

void probar() {
    notas[0] = 5;
}
