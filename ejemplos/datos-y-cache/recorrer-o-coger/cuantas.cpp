#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <string_view>
#include <vector>

constexpr std::size_t N = 1 << 20;

// region: bloques
template <int K> struct Bloque { // K partículas, con cada campo seguido
    float x[K], y[K], vx[K], vy[K];
};
// endregion
struct Junta { float x, y, vx, vy; float pintura[12]; };
struct Caliente { float x, y, vx, vy; };

using Direccion = std::uintptr_t;
struct Campos { Direccion x, y, vx, vy; }; // dónde está cada uno

Direccion donde(const float &f) { return reinterpret_cast<Direccion>(&f); }

template <class T> T *pide(std::size_t cuantos) {
    std::size_t bytes = (cuantos * sizeof(T) + 4095) / 4096 * 4096;
    return static_cast<T *>(std::aligned_alloc(4096, bytes));
}

// En cuántos trozos distintos de ese tamaño caen unas direcciones.
template <class F> std::size_t trozos(std::size_t bytes, F direcciones) {
    std::vector<Direccion> vistos;
    direcciones([&](Direccion d) { vistos.push_back(d / bytes); });
    std::ranges::sort(vistos);
    auto repetidos = std::ranges::unique(vistos);
    return vistos.size() - repetidos.size();
}

template <class F> void cuenta(std::string_view nombre, F particula) {
    auto solo_x = [&](auto mira) {
        for (std::size_t i = 0; i < N; i += 1) mira(particula(i).x);
    };
    auto todos = [&](auto mira) {
        for (std::size_t i = 0; i < N; i += 1) {
            Campos c = particula(i);
            mira(c.x), mira(c.y), mira(c.vx), mira(c.vy);
        }
    };
    auto una = [&](auto mira) {
        Campos c = particula(777'777);
        mira(c.x), mira(c.y), mira(c.vx), mira(c.vy);
    };
    std::println("{:14}{:10}{:12}{:12}{:9}", nombre, trozos(64, solo_x),
                 trozos(64, todos), trozos(64, una), trozos(4096, una));
}

int main() {
    std::println("{:14}{:>10}{:>12}{:>12}{:>9}", "", "solo la x",
                 "los cuatro", "una suelta", "páginas");
    auto *juntas = pide<Junta>(N);
    cuenta("juntas", [&](std::size_t i) {
        auto &p = juntas[i];
        return Campos{donde(p.x), donde(p.y), donde(p.vx), donde(p.vy)};
    });
    auto *calientes = pide<Caliente>(N);
    cuenta("calientes", [&](std::size_t i) {
        auto &p = calientes[i];
        return Campos{donde(p.x), donde(p.y), donde(p.vx), donde(p.vy)};
    });
    float *x = pide<float>(N), *y = pide<float>(N);
    float *vx = pide<float>(N), *vy = pide<float>(N);
    cuenta("columnas", [&](std::size_t i) {
        return Campos{donde(x[i]), donde(y[i]), donde(vx[i]),
                      donde(vy[i])};
    });
    auto en_bloques = [&]<int K>(Bloque<K> *bloques) {
        return [=](std::size_t i) {
            auto &b = bloques[i / K];
            std::size_t j = i % K;
            return Campos{donde(b.x[j]), donde(b.y[j]), donde(b.vx[j]),
                          donde(b.vy[j])};
        };
    };
    cuenta("bloques de 16", en_bloques(pide<Bloque<16>>(N / 16)));
    cuenta("bloques de 4", en_bloques(pide<Bloque<4>>(N / 4)));
}
