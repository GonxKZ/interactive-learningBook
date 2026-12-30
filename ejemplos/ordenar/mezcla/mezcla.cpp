#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

struct Llegada {
    int minutos = 0;
    char quien = ' ';
};

long comparaciones = 0;

// region: mezclar
/** Junta dos trozos que ya están en orden. Con dos tiempos iguales pasa antes el de la izquierda. */
void mezclar(const Llegada* a, const Llegada* fin_a, const Llegada* b, const Llegada* fin_b, Llegada* sale) {
    while (a != fin_a && b != fin_b) {
        ++comparaciones;
        *sale++ = b->minutos < a->minutos ? *b++ : *a++;
    }
    sale = std::copy(a, fin_a, sale);
    std::copy(b, fin_b, sale);
}
// endregion

void ver(const std::vector<Llegada>& v) {
    for (const Llegada& una : v) std::printf("%d%c  ", una.minutos, una.quien);
    std::puts("");
}

// region: ordenar
/** Junta los trozos de uno en uno, luego de dos en dos, de cuatro en cuatro… y va y viene entre dos arrays. */
void ordenar(std::vector<Llegada>& v, bool contar_pasadas = false) {
    std::vector<Llegada> otra(v.size());
    const std::size_t n = v.size();
    for (std::size_t largo = 1; largo < n; largo *= 2) {
        for (std::size_t i = 0; i < n; i += 2 * largo) {
            const std::size_t medio = std::min(i + largo, n), fin = std::min(i + 2 * largo, n);
            mezclar(&v[i], &v[0] + medio, &v[0] + medio, &v[0] + fin, &otra[i]);
        }
        v.swap(otra);
        if (contar_pasadas) ver(v);
    }
}
// endregion

int main() {
    std::vector<Llegada> carrera{{52, 'a'}, {47, 'b'}, {61, 'c'}, {47, 'd'}, {58, 'e'}, {49, 'f'}, {47, 'g'}, {55, 'h'}};
    ver(carrera);
    ordenar(carrera, true);

    std::mt19937 azar(6);
    std::puts("\n       n    comparaciones    n·log2 n");
    for (std::size_t n : {std::size_t{1} << 10, std::size_t{1} << 15, std::size_t{1} << 20}) {
        std::vector<Llegada> muchas(n);
        for (Llegada& una : muchas) una.minutos = static_cast<int>(azar() >> 1);
        comparaciones = 0;
        ordenar(muchas);
        std::printf("%8zu  %15ld  %10.0f\n", n, comparaciones, n * std::log2(n));
    }
}
