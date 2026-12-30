// El mismo cálculo dos veces: pasando por la entidad para llegar a cada
// componente, o recorriendo los componentes seguidos.
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdlib>
#include <memory>
#include <print>
#include <random>
#include <span>
#include <string_view>
#include <vector>

// Un componente que ocupa `N` bytes y del que se cambian cuatro.
template <std::size_t N>
struct Componente {
    int valor = 1;
    std::array<std::byte, N - sizeof(int)> resto{};
    void actualiza() { valor = valor * 3 + 1; }
};
template <>
struct Componente<4> {
    int valor = 1;
    void actualiza() { valor = valor * 3 + 1; }
};

// region: entidad
template <std::size_t N>
struct Entidad {
    std::unique_ptr<Componente<N>> fisica, cerebro, dibujo;
};

template <std::size_t N>
[[gnu::noinline]]
void mide_saltando(std::span<const std::unique_ptr<Entidad<N>>> todas) {
    for (const auto& una : todas) una->fisica->actualiza();
}
// endregion

// region: seguidos
template <std::size_t N>
[[gnu::noinline]]
void mide_seguidos(std::span<Componente<N>> fisicas) {
    for (Componente<N>& una : fisicas) una.actualiza();
}
// endregion

// Entre un fotograma y otro, el resto del juego toca 8 MiB de otras cosas.
void pasa_el_resto_del_juego() {
    static std::vector<unsigned char> otras_cosas(std::size_t{1} << 23);
    for (std::size_t i = 0; i < otras_cosas.size(); i += 64) ++otras_cosas[i];
}

template <std::size_t N>
long prueba(std::string_view como, std::size_t cuantas, int vueltas) {
    long suma = 0;
    if (como == "saltando") {
        std::vector<std::unique_ptr<Entidad<N>>> todas;
        for (std::size_t i = 0; i < cuantas; ++i) {
            todas.push_back(std::make_unique<Entidad<N>>(
                std::make_unique<Componente<N>>(),
                std::make_unique<Componente<N>>(),
                std::make_unique<Componente<N>>()));
        }
        std::ranges::shuffle(todas, std::mt19937{2014});
        for (int v = 0; v < vueltas; ++v) {
            pasa_el_resto_del_juego();
            mide_saltando<N>(todas);
        }
        for (const auto& una : todas) suma += una->fisica->valor;
    } else {
        std::vector<Componente<N>> fisicas(cuantas);
        for (int v = 0; v < vueltas; ++v) {
            pasa_el_resto_del_juego();
            mide_seguidos<N>(fisicas);
        }
        for (const auto& una : fisicas) suma += una.valor;
    }
    return suma;
}

int main(int argc, char** argv) {
    if (argc < 5) return 2;
    const std::string_view como = argv[1];
    const auto cuantas = std::size_t(std::atol(argv[3]));
    const int vueltas = std::atoi(argv[4]);
    switch (std::atoi(argv[2])) {
        case 4: std::println("{}", prueba<4>(como, cuantas, vueltas)); break;
        case 16: std::println("{}", prueba<16>(como, cuantas, vueltas)); break;
        case 64: std::println("{}", prueba<64>(como, cuantas, vueltas)); break;
        default: return 2;
    }
}
