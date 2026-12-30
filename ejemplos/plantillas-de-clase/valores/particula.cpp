#include <array>
#include <print>

template <int Dimensiones>
struct Particula {
    std::array<double, Dimensiones> posicion{};
    std::array<double, Dimensiones> velocidad{};

    void avanzar(double segundos) {
        for (int i = 0; i < Dimensiones; ++i) posicion[i] += velocidad[i] * segundos;
    }
};

int main() {
    Particula<2> plana{{0, 10}, {3, -1}};
    Particula<3> con_altura{{0, 10, 5}, {3, -1, 2}};
    plana.avanzar(2);
    con_altura.avanzar(2);
    std::println("{} {}", plana.posicion, sizeof plana);
    std::println("{} {}", con_altura.posicion, sizeof con_altura);
}
