// Los mismos puntos, a su aire o uno en cada celda, con dos dimensiones o con más.
#include "basico.hpp"

// region: tirar
// Qué parte de un cubo de tantas dimensiones queda a menos de 1 de la
// esquina.
double al_azar(int dimensiones, int puntos, Azar& azar) {
    int dentro = 0;
    for (int i = 0; i < puntos; ++i) {
        float lejos = 0;
        for (int d = 0; d < dimensiones; ++d) {
            const float x = azar();
            lejos += x * x;
        }
        dentro += lejos < 1;
    }
    return static_cast<double>(dentro) / puntos;
}

double por_celdas(int dimensiones, int por_lado, int puntos, Azar& azar) {
    const float lado = 1.0F / static_cast<float>(por_lado);
    int dentro = 0;
    for (int i = 0; i < puntos; ++i) {
        float lejos = 0;
        int celda = i;
        for (int d = 0; d < dimensiones; ++d) {
            const auto columna = static_cast<float>(celda % por_lado);
            const float x = (columna + azar()) * lado;
            celda /= por_lado;
            lejos += x * x;
        }
        dentro += lejos < 1;
    }
    return static_cast<double>(dentro) / puntos;
}
// endregion

double bola(int d) {  // la parte exacta
    const double media = d / 2.0;
    return std::pow(std::numbers::pi, media) / std::tgamma(media + 1) / std::pow(2.0, d);
}

int main() {
    std::printf("4096 puntos\n\ndimensiones  celdas por lado   parte dentro   al azar   por celdas  gana\n");
    for (int dimensiones : {2, 3, 4, 6, 12}) {
        const int por_lado = static_cast<int>(std::lround(std::pow(4096.0, 1.0 / dimensiones)));
        const double exacto = bola(dimensiones);
        const int veces = 4000;
        std::vector<double> a(static_cast<std::size_t>(veces)), b(a);
        por_filas(veces, [&](int v) {
            Azar azar(static_cast<std::uint64_t>(9000 + v));
            const double x = al_azar(dimensiones, 4096, azar) - exacto;
            const double y = por_celdas(dimensiones, por_lado, 4096, azar) - exacto;
            a[static_cast<std::size_t>(v)] = x * x;
            b[static_cast<std::size_t>(v)] = y * y;
        });
        double sa = 0, sb = 0;
        for (double x : a) sa += x;
        for (double x : b) sb += x;
        const double fa = 100 * std::sqrt(sa / veces) / exacto;
        const double fb = 100 * std::sqrt(sb / veces) / exacto;
        std::printf("%7d        %7d            %8.5f    %6.2f %%    %6.2f %%  %5.1f\n", dimensiones,
                    por_lado, exacto, fa, fb, fb > 0 ? fa / fb : 0);
    }
}
