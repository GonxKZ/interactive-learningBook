// Qué compara cada una, pareja a pareja, y en qué orden lo deja. De cada pareja se escribe el sitio de los dos en el array,
// y «fuera» si es un valor que la función ha sacado de él.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>

int const* notas = nullptr;

void sitio(int const& nota) {
    auto lugar = &nota - notas;
    lugar >= 0 && lugar < 8 ? std::printf("%td", lugar) : std::printf("fuera");
}
void pareja(int const& a, int const& b) {
    std::printf(" ");
    sitio(a);
    std::printf("-");
    sitio(b);
}

int por_entero(void const* a, void const* b) {
    int x = *static_cast<int const*>(a), y = *static_cast<int const*>(b);
    pareja(*static_cast<int const*>(a), *static_cast<int const*>(b));
    return (x > y) - (x < y);
}

// La equivocada. Coge ocho bytes de cada dirección con `memcpy`, que no exige que estén alineados.
int por_double(void const* a, void const* b) {
    double x, y;
    std::memcpy(&x, a, sizeof x);
    std::memcpy(&y, b, sizeof y);
    pareja(*static_cast<int const*>(a), *static_cast<int const*>(b));
    return (x > y) - (x < y);
}

template <class Ordenar>
void probar(char const* quien, int const (&como_llegan)[8], Ordenar ordenar) {
    int copia[9] = {};  // Detrás de las ocho hay un cero, que es lo que leerá la equivocada.
    std::copy(como_llegan, como_llegan + 8, copia);
    notas = copia;
    std::printf("%s:", quien);
    ordenar(copia);
    std::printf(" | ");
    for (int i = 0; i < 8; i++) std::printf("%d", copia[i]);
    std::puts("");
}

int main() {
    int const listas[3][8] = {{5, 3, 9, 1, 7, 2, 8, 4}, {1, 2, 3, 4, 5, 7, 8, 9}, {9, 8, 7, 5, 4, 3, 2, 1}};
    for (auto const& lista : listas) {
        probar("qsort int", lista, [](int* v) { std::qsort(v, 8, sizeof *v, por_entero); });
        probar("qsort double", lista, [](int* v) { std::qsort(v, 8, sizeof *v, por_double); });
        probar("sort", lista, [](int* v) {
            std::sort(v, v + 8, [](int const& a, int const& b) { return pareja(a, b), a < b; });
        });
    }
}
