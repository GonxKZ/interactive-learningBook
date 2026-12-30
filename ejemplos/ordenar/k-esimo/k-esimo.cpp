#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <vector>

long comparaciones = 0;
bool menor(int a, int b) { return ++comparaciones, a < b; }

// region: quickselect
/** Deja en v[k] el que estaría ahí con todo en orden. Tras cada partición sigue solo con el trozo donde cae k. */
void quickselect(std::vector<int>& v, std::ptrdiff_t k, std::mt19937& azar) {
    std::ptrdiff_t primero = 0, ultimo = std::ssize(v) - 1;
    while (primero < ultimo) {
        const int pivote = v[std::uniform_int_distribution<std::ptrdiff_t>(primero, ultimo)(azar)];
        std::ptrdiff_t i = primero, j = ultimo;
        while (i <= j) {
            while (menor(v[i], pivote)) ++i;
            while (menor(pivote, v[j])) --j;
            if (i <= j) std::swap(v[i++], v[j--]);
        }
        if (k <= j) ultimo = j;
        else if (k >= i) primero = i;
        else return;
    }
}
// endregion

int main() {
    constexpr int N = 1 << 20;
    std::mt19937 azar(21);
    std::vector<int> datos(N);
    std::iota(datos.begin(), datos.end(), 0);

    const auto media = [&](std::ptrdiff_t k, auto hacer) {
        long total = 0;
        for (int vez = 0; vez < 25; ++vez) {
            std::shuffle(datos.begin(), datos.end(), azar);
            std::vector<int> v = datos;
            comparaciones = 0;
            hacer(v, k);
            total += comparaciones;
            if (v[k] != k) std::abort();
        }
        return static_cast<double>(total) / 25 / N;
    };
    std::puts("comparaciones por elemento, media de 25    el décimo   el del medio");
    const auto fila = [&](const char* nombre, auto hacer) {
        std::printf("%-40s %12.2f %14.2f\n", nombre, media(9, hacer), media(N / 2, hacer));
    };
    fila("quickselect", [&](std::vector<int>& v, std::ptrdiff_t k) { quickselect(v, k, azar); });
    fila("std::nth_element", [](std::vector<int>& v, std::ptrdiff_t k) {
        std::nth_element(v.begin(), v.begin() + k, v.end(), menor);
    });
    fila("std::partial_sort", [](std::vector<int>& v, std::ptrdiff_t k) {
        std::partial_sort(v.begin(), v.begin() + k + 1, v.end(), menor);
    });
    fila("std::sort", [](std::vector<int>& v, std::ptrdiff_t) { std::sort(v.begin(), v.end(), menor); });
}
