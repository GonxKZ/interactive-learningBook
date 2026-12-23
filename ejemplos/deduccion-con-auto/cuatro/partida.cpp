#include <array>
#include <print>

constexpr int casillas = 8;
constinit int turnos = 0;

consteval int color(int rojo, int verde, int azul) {
    return rojo * 65536 + verde * 256 + azul;
}

int main(int argc, char**) {
    std::array<int, casillas> tablero{};
    const int jugadores = argc;
    ++turnos;
    std::println("{} casillas, {} jugador, turno {}, fondo {:06x}",
                 tablero.size(), jugadores, turnos, color(208, 28, 28));
}
