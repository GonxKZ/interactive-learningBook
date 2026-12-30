#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <random>
#include <set>
#include <vector>

#include "arbol-mas.hpp"

// region: bloques
// Apunta en qué bloque de memoria está cada cosa que se mira. No cuenta dos veces el mismo.
struct Bloques {
    std::set<std::uintptr_t> lineas, paginas;

    void mira(const void* p, std::size_t bytes = 4) {
        const auto desde = reinterpret_cast<std::uintptr_t>(p);
        for (std::uintptr_t b = desde / 64; b <= (desde + bytes - 1) / 64; ++b) lineas.insert(b);
        for (std::uintptr_t b = desde / 4096; b <= (desde + bytes - 1) / 4096; ++b) paginas.insert(b);
    }
};
// endregion

Bloques* apunta = nullptr;

// Compara dos claves y apunta dónde estaba la que no es la buscada.
struct Mirando {
    static inline const int* pedida = nullptr;
    bool operator()(const int& a, const int& b) const {
        if (apunta) apunta->mira(&a == pedida ? &b : &a);
        return a < b;
    }
};

template <std::size_t Bytes>
void baja(const ArbolMas<Bytes>& t, int x, Bloques& b) {
    for (const void* nodo : t.camino(x)) b.mira(nodo, Bytes);
}

int main() {
    std::mt19937 azar(8);
    std::vector<int> claves(1'000'000);
    for (int& c : claves) c = int(azar() >> 1);
    std::set<int, Mirando> binario;
    auto de64 = std::make_unique<ArbolMas<64>>();
    auto de4096 = std::make_unique<ArbolMas<4096>>();
    for (int c : claves) {
        binario.insert(c);
        de64->insertar(c);
        de4096->insertar(c);
    }
    std::vector<int> pide(2'000);
    for (int& x : pide) x = claves[azar() % claves.size()];
    std::ranges::sort(claves);

    std::puts("                         líneas de 64 B   páginas de 4 KiB");
    auto fila = [&](const char* nombre, auto busca) {
        double lineas = 0, paginas = 0;
        for (const int& x : pide) {
            Bloques b;
            Mirando::pedida = &x;
            apunta = &b;
            busca(x, b);
            apunta = nullptr;
            lineas += double(b.lineas.size());
            paginas += double(b.paginas.size());
        }
        std::printf("%-24s %14.1f %18.1f\n", nombre, lineas / double(pide.size()), paginas / double(pide.size()));
    };
    fila("std::set", [&](const int& x, Bloques&) { (void)binario.lower_bound(x); });
    fila("array ordenado", [&](const int& x, Bloques&) { (void)std::lower_bound(claves.begin(), claves.end(), x, Mirando{}); });
    fila("B+, nodos de 64 B", [&](int x, Bloques& b) { baja(*de64, x, b); });
    fila("B+, nodos de 4 KiB", [&](int x, Bloques& b) { baja(*de4096, x, b); });

    std::puts("\nmil claves seguidas");
    fila("std::set", [&](const int& x, Bloques& b) {
        auto it = binario.lower_bound(x);
        for (int i = 0; i < 1000 && it != binario.end(); ++i, ++it) b.mira(&*it);
    });
    fila("array ordenado", [&](const int& x, Bloques& b) {
        const auto it = std::lower_bound(claves.begin(), claves.end(), x, Mirando{});
        for (auto i = it; i != claves.end() && i - it < 1000; ++i) b.mira(&*i);
    });
    fila("B+, nodos de 64 B", [&](int x, Bloques& b) {
        baja(*de64, x, b);
        auto* hoja = static_cast<const ArbolMas<64>::Hoja*>(de64->camino(x).back());
        for (int faltan = 1000; hoja && faltan > 0; hoja = hoja->siguiente) {
            b.mira(hoja, 64);
            faltan -= hoja->cuantas;
        }
    });
}
