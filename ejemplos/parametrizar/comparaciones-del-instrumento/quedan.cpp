// Dos funciones que ordenan, cada una con su comparación. Se compila y se mira cuál de las comparaciones sigue siendo una
// función a la que se pueda llamar.
#include <algorithm>
#include <cstdlib>

static int por_entero(void const* a, void const* b) {
    int x = *static_cast<int const*>(a), y = *static_cast<int const*>(b);
    return (x > y) - (x < y);
}

struct Menor {
    bool operator()(int a, int b) const { return a < b; }
};

void con_qsort(int* v, std::size_t n) { std::qsort(v, n, sizeof *v, por_entero); }
void con_sort(int* v, std::size_t n) { std::sort(v, v + n, Menor{}); }
