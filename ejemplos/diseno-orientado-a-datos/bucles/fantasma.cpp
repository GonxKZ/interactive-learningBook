// El mismo bucle con los miembros de la clase y con copias. Solo cambia lo
// que el compilador puede dar por seguro.
#include <cstdint>
#include <cstdlib>
#include <memory>
#include <string_view>

// region: miembros
struct Chispas {
    float *x, *vx;
    std::uint8_t* visible;
    int cuantas;
    float dt, borde;

    void avanza() {
        for (int i = 0; i < cuantas; ++i) {
            x[i] += vx[i] * dt;
            visible[i] = x[i] < borde;
        }
    }
    // endregion

    // region: copias
    void avanza_con_copias() {
        const int n = cuantas;
        const float paso = dt, tope = borde;
        float* const xs = x;
        const float* const vs = vx;
        std::uint8_t* const se_ve = visible;
        for (int i = 0; i < n; ++i) {
            const float nueva = xs[i] + vs[i] * paso;
            xs[i] = nueva;
            se_ve[i] = nueva < tope;
        }
    }
    // endregion
};

[[gnu::noinline]] void mide_miembros(Chispas& c) { c.avanza(); }
[[gnu::noinline]] void mide_copias(Chispas& c) { c.avanza_con_copias(); }

int main(int argc, char** argv) {
    if (argc < 2) return 2;
    constexpr int CUANTAS = 100'000;
    const auto x = std::make_unique<float[]>(CUANTAS);
    const auto vx = std::make_unique<float[]>(CUANTAS);
    const auto visible = std::make_unique<std::uint8_t[]>(CUANTAS);
    for (int i = 0; i < CUANTAS; ++i) vx[std::size_t(i)] = float(i % 7);
    Chispas c{x.get(), vx.get(), visible.get(), CUANTAS, 1.0F / 64, 0.05F};
    if (std::string_view{argv[1]} == "miembros")
        mide_miembros(c);
    else
        mide_copias(c);
}
