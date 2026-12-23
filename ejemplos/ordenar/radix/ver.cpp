#include <cstdio>
#include <string>
#include <string_view>

#include "radix.hpp"

struct Llegada {
    char quien;
    int categoria;
};

void ver(const char* que, const std::vector<int>& v) {
    std::printf("%-22s", que);
    for (int x : v) std::printf(" %03d", x);
    std::puts("");
}

void ver(const char* que, const std::vector<Llegada>& v) {
    std::printf("%-15s", que);
    for (const Llegada& una : v) std::printf(" %d%c", una.categoria, una.quien);
    std::puts("");
}

int main(int cuantas, char** palabras) {
    if (cuantas > 1 && std::string_view{palabras[1]} == "categorias") {
        // region: categorias
        const std::vector<Llegada> meta{{'b', 2}, {'d', 0}, {'g', 2}, {'f', 1}, {'a', 0}, {'h', 2}, {'e', 0}, {'c', 1}};
        std::vector<Llegada> podio(meta.size());
        repartir<3>(meta, podio, [](const Llegada& una) { return una.categoria; });
        // endregion
        ver("como llegan", meta);
        ver("por categoría", podio);
        return 0;
    }
    std::vector<int> v{418, 73, 905, 436, 270, 913, 75, 408}, otro(v.size());
    ver("como llegan", v);
    const char* pasadas[] = {"por las unidades", "por las decenas", "por las centenas"};
    int peso = 1;
    for (const char* pasada : pasadas) {
        repartir<10>(v, otro, [peso](int x) { return static_cast<std::size_t>(x / peso % 10); });
        v.swap(otro);
        ver(pasada, v);
        peso *= 10;
    }
}
