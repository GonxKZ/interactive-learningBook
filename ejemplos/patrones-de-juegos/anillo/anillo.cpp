#include <array>
#include <cstdint>
#include <deque>
#include <print>
#include <random>

// region: con-hueco
struct ConHueco {  // siempre queda un sitio sin usar
    static constexpr unsigned SITIOS = 16;
    std::array<int, SITIOS> sitio{};
    unsigned cabeza = 0, cola = 0;  // de dónde se lee y dónde se escribe

    bool vacio() const { return cabeza == cola; }
    bool lleno() const { return (cola + 1) % SITIOS == cabeza; }
    unsigned cuantas() const { return (cola + SITIOS - cabeza) % SITIOS; }
    bool pon(int x) {
        if (lleno()) return false;
        sitio[cola] = x;
        cola = (cola + 1) % SITIOS;
        return true;
    }
    int saca() {
        const int x = sitio[cabeza];
        cabeza = (cabeza + 1) % SITIOS;
        return x;
    }
};
// endregion

// region: contando
template <class Cuenta, unsigned SITIOS>
struct Contando {  // las dos cuentas no dejan nunca de subir
    std::array<int, SITIOS> sitio{};
    Cuenta puestas = 0, sacadas = 0;

    Cuenta cuantas() const { return Cuenta(puestas - sacadas); }
    bool vacio() const { return cuantas() == 0; }
    bool lleno() const { return cuantas() == SITIOS; }
    bool pon(int x) {
        if (lleno()) return false;
        sitio[puestas++ % SITIOS] = x;
        return true;
    }
    int saca() { return sitio[sacadas++ % SITIOS]; }
};
// endregion

// region: sin-mirar
struct SinMirar : ConHueco {  // como la primera, pero nadie pregunta si cabe
    void pon(int x) {
        sitio[cola] = x;
        cola = (cola + 1) % SITIOS;
    }
};
// endregion

// Un millón de operaciones al azar contra una cola que se sabe que va bien.
template <class Anillo>
long errores() {
    std::mt19937 azar{7};
    Anillo a;
    std::deque<int> bien;
    long mal = 0;
    for (int i = 0; i < 1'000'000; ++i) {
        if (azar() % 100 < 52) {
            if (a.pon(i)) bien.push_back(i);
        } else if (!a.vacio()) {
            if (bien.empty() || a.saca() != bien.front()) ++mal;
            if (!bien.empty()) bien.pop_front();
        }
        if (std::size_t(a.cuantas()) != bien.size()) ++mal;
    }
    return mal;
}

int main() {
    // region: cuantas
    SinMirar sin_mirar;
    for (int i = 1; i <= 20; ++i) {
        sin_mirar.pon(i);
        if (i >= 14 && i <= 18)
            std::println("puestas {}, dice que hay {}", i, sin_mirar.cuantas());
    }
    std::println("la primera que sale es la {}", sin_mirar.saca());
    // endregion

    ConHueco a;
    Contando<std::uint32_t, 16> b;
    int caben_a = 0, caben_b = 0;
    while (a.pon(0)) ++caben_a;
    while (b.pon(0)) ++caben_b;
    std::println("");
    std::println("dejando un hueco caben {}, contando caben {}", caben_a, caben_b);
    std::println("errores en un millón: {} y {}", errores<ConHueco>(),
                 errores<Contando<std::uint32_t, 16>>());
    std::println("con cuentas de un byte, 16 sitios: {}, y 10 sitios: {}",
                 errores<Contando<std::uint8_t, 16>>(),
                 errores<Contando<std::uint8_t, 10>>());
}
