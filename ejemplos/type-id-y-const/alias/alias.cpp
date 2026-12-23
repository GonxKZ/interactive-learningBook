#include <type_traits>

using Puntero = int*;
#define PUNTERO int*

int uno = 1, otro = 2;

const Puntero p1 = &uno;
const PUNTERO p2 = &uno;

static_assert(std::is_same_v<decltype(p1), int* const>);
static_assert(std::is_same_v<decltype(p2), int const*>);

void probar() {
    *p1 = 5;
    p2 = &otro;
}
