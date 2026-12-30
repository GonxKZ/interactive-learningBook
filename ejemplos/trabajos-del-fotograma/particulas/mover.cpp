#include <cstdlib>

#include "caja.hpp"

// ./mover CUANTAS PASOS SEMILLA HILOS TROZOS escribe cómo queda cada partícula.
int main(int argc, char** argv) {
    if (argc != 6) return 2;
    const int cuantas = std::atoi(argv[1]), pasos = std::atoi(argv[2]);
    const auto semilla = static_cast<std::uint32_t>(std::atoi(argv[3]));
    const int hilos = std::atoi(argv[4]), trozos = std::atoi(argv[5]);

    Caja caja{partida(cuantas, semilla), lado_para(cuantas), trozos};
    Sistema s{hilos, hilos + 1};
    s.correr([&] {
        for (int k = 0; k < pasos; ++k) caja.paso(s);
    });
    std::vector<Movil> todas = caja.moviles();
    std::ranges::sort(todas, {}, &Movil::id);
    for (const Movil& p : todas)
        std::printf("%u %08x %08x %08x %08x\n", p.id,
                    std::bit_cast<std::uint32_t>(p.x),
                    std::bit_cast<std::uint32_t>(p.y),
                    std::bit_cast<std::uint32_t>(p.vx),
                    std::bit_cast<std::uint32_t>(p.vy));
}
