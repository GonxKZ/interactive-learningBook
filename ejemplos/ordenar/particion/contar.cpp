#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <vector>

#include "particiones.hpp"

int hondura = 0;

/** Va primero al trozo pequeño y sigue con el grande en el mismo marco, para no llenar la pila. */
void con_lomuto(int* v, std::ptrdiff_t n, Cuentas& c, int nivel = 1) {
    for (; n > 1; ++nivel) {
        hondura = std::max(hondura, nivel);
        const std::ptrdiff_t k = lomuto(v, n, c);
        int* const detras = v + k + 1;
        const std::ptrdiff_t quedan = n - k - 1;
        if (k < quedan) {
            con_lomuto(v, k, c, nivel + 1);
            v = detras, n = quedan;
        } else {
            con_lomuto(detras, quedan, c, nivel + 1);
            n = k;
        }
    }
}

void con_hoare(int* v, std::ptrdiff_t n, Cuentas& c, int nivel = 1) {
    for (; n > 1; ++nivel) {
        hondura = std::max(hondura, nivel);
        const std::ptrdiff_t k = hoare(v, n, c);
        if (k < n - k) {
            con_hoare(v, k, c, nivel + 1);
            v += k, n -= k;
        } else {
            con_hoare(v + k, n - k, c, nivel + 1);
            n = k;
        }
    }
}

int main() {
    constexpr int N = 10'000;
    std::mt19937 azar(8);
    std::vector<int> distintos(N), pocos(N), iguales(N, 7);
    std::iota(distintos.begin(), distintos.end(), 0);
    std::shuffle(distintos.begin(), distintos.end(), azar);
    for (int& x : pocos) x = static_cast<int>(azar() % 16);

    std::puts("                         comparaciones  intercambios  niveles");
    const struct {
        const char* nombre;
        const std::vector<int>& datos;
    } entradas[] = {{"todos distintos   ", distintos}, {"dieciséis valores ", pocos}, {"todos iguales     ", iguales}};
    for (const auto& [nombre, datos] : entradas) {
        for (const auto& [manera, ordenar] : {std::pair{"Lomuto", con_lomuto}, std::pair{"Hoare", con_hoare}}) {
            std::vector<int> v = datos;
            Cuentas c;
            hondura = 0;
            ordenar(v.data(), N, c, 1);
            if (!std::is_sorted(v.begin(), v.end())) std::abort();
            std::printf("%s %-6s %12ld %13ld %8d\n", ordenar == con_lomuto ? nombre : "                  ", manera,
                        c.comparaciones, c.intercambios, hondura);
        }
    }
}
