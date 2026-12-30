#include "caja.hpp"

// La energía de las partículas, sumada por trozos y con precisión simple.
int main() {
    constexpr int cuantas = 16384;
    Caja caja{partida(cuantas, 2026), lado_para(cuantas), 64};
    Sistema s{8, 9};
    std::vector<Movil> p;
    s.correr([&] {
        for (int k = 0; k < 100; ++k) caja.paso(s);
        p = caja.moviles();

        for (int trozos : {1, 2, 8, 64, 1000}) {
            // region: sumar
            std::vector<float> partes(static_cast<std::size_t>(trozos), 0.0f);
            std::vector<Trabajo> trabajos;
            for (int t = 0; t < trozos; ++t)
                trabajos.push_back({[&, t] {
                    float suma = 0.0f;
                    const Tramo mio = tramo(cuantas, t, trozos);
                    for (int i = mio.desde; i < mio.hasta; ++i) {
                        const Movil& m = p[static_cast<std::size_t>(i)];
                        suma = suma + 0.5f * (m.vx * m.vx + m.vy * m.vy);
                    }
                    partes[static_cast<std::size_t>(t)] = suma;
                }});
            Contador c;
            s.lanzar(std::move(trabajos), c);
            s.esperar(c);
            float energia = 0.0f;
            for (float parte : partes) energia = energia + parte;
            // endregion
            std::println("{:4} trozos   {:.4f}   {:08x}", trozos, energia,
                         std::bit_cast<std::uint32_t>(energia));
        }
    });
}
