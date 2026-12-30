#include <cstdio>
#include <vector>

/** Las dos particiones de `particiones.hpp`, que además enseñan el array después de cada intercambio. */
void ver(const std::vector<int>& v, int a, int b) {
    for (int i = 0; i < std::ssize(v); ++i) std::printf(i == a || i == b ? "[%2d]" : " %2d ", v[i]);
    std::puts("");
}

void lomuto(std::vector<int> v) {
    const int ultimo = static_cast<int>(v.size()) - 1, pivote = v[ultimo];
    int menores = 0, cambios = 0;
    for (int i = 0; i < ultimo; ++i)
        if (v[i] < pivote) {
            std::swap(v[i], v[menores]);
            ver(v, menores++, i);
            ++cambios;
        }
    std::swap(v[menores], v[ultimo]);
    ver(v, menores, ultimo);
    std::printf("%d intercambios, y el %d ya está en su sitio\n", cambios + 1, pivote);
}

void hoare(std::vector<int> v) {
    const int pivote = v[(v.size() - 1) / 2];
    int i = -1, j = static_cast<int>(v.size()), cambios = 0;
    while (true) {
        do ++i;
        while (v[i] < pivote);
        do --j;
        while (pivote < v[j]);
        if (i >= j) break;
        std::swap(v[i], v[j]);
        ver(v, i, j);
        ++cambios;
    }
    std::printf("%d intercambios, y a la izquierda quedan %d\n", cambios, j + 1);
}

int main() {
    const std::vector<int> v{31, 7, 60, 12, 45, 28, 50, 3, 40, 18, 22, 30};
    std::puts("Lomuto, con el 30 de pivote");
    ver(v, -1, -1);
    lomuto(v);
    std::puts("\nHoare, con el 28 de pivote");
    ver(v, -1, -1);
    hoare(v);
}
