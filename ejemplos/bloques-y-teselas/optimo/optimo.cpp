// Pasa la misma lista de líneas por dos cachés sin conjuntos. Una echa
// la que lleva más tiempo sin usarse. La otra conoce el futuro.
#include <algorithm>
#include <cstddef>
#include <print>
#include <vector>

using Lista = std::vector<int>;

// region: lru
int con_lru(const Lista &pedidas, std::size_t caben) {
    std::vector<int> cache;                   // la más reciente, al final
    int fallos = 0;
    for (int linea : pedidas) {
        auto sitio = std::ranges::find(cache, linea);
        if (sitio != cache.end()) {
            cache.erase(sitio);
        } else {
            fallos += 1;
            if (cache.size() == caben) cache.erase(cache.begin());
        }
        cache.push_back(linea);
    }
    return fallos;
}
// endregion

// region: optimo
int con_el_futuro(const Lista &pedidas, std::size_t caben) {
    std::vector<int> cache;
    int fallos = 0;
    for (std::size_t i = 0; i < pedidas.size(); i += 1) {
        if (std::ranges::contains(cache, pedidas[i])) continue;
        fallos += 1;
        if (cache.size() == caben) {
            auto vuelve = [&](int linea) {     // cuándo se pide otra vez
                return std::ranges::find(pedidas.begin() + long(i) + 1,
                                         pedidas.end(), linea);
            };
            cache.erase(std::ranges::max_element(cache, {}, vuelve));
        }
        cache.push_back(pedidas[i]);
    }
    return fallos;
}
// endregion

Lista vueltas(int lineas, int cuantas) {
    Lista lista;
    for (int v = 0; v < cuantas; v += 1)
        for (int l = 0; l < lineas; l += 1) lista.push_back(l);
    return lista;
}

// Matrices de 24 × 24 con ocho números por línea.
Lista multiplicar(int s) {
    constexpr int N = 24;
    Lista lista;
    for (int i1 = 0; i1 < N; i1 += s)
        for (int j1 = 0; j1 < N; j1 += s)
            for (int k1 = 0; k1 < N; k1 += s)
                for (int i = i1; i < i1 + s; i += 1)
                    for (int j = j1; j < j1 + s; j += 1)
                        for (int k = k1; k < k1 + s; k += 1) {
                            lista.push_back((i * N + k) / 8);
                            lista.push_back((k * N + j) / 8 + 100);
                            lista.push_back((i * N + j) / 8 + 200);
                        }
    return lista;
}

int main() {
    std::println("{:<26}{:>9}{:>7}{:>17}", "", "el futuro", "LRU",
                 "LRU y el doble");
    auto fila = [](const char *que, const Lista &lista) {
        std::println("{:<26}{:>9}{:>7}{:>17}", que,
                     con_el_futuro(lista, 16), con_lru(lista, 16),
                     con_lru(lista, 32));
    };
    fila("20 vueltas a 17 líneas", vueltas(17, 20));
    fila("multiplicar, sin teselas", multiplicar(24));
    fila("multiplicar, teselas de 8", multiplicar(8));
    fila("multiplicar, teselas de 4", multiplicar(4));
}
