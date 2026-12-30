// Cien barras de 10 cm y 100 g, y una persona de 80 kg colgada de la última.
#include <print>
#include <vector>

constexpr double G = 9.8, LARGO = 0.1;
constexpr int BARRAS = 100;

struct Bola {
    double y, v, w;
};

// region: colgar
double estirada(int pasos_por_segundo, int vueltas) {
    double h = 1.0 / pasos_por_segundo;
    std::vector<Bola> bolas{{0, 0, 0}};
    for (int i = 1; i <= BARRAS; ++i) bolas.push_back({-i * LARGO, 0, i == BARRAS ? 1 / 80.0 : 1 / 0.1});

    for (int paso = 0; paso < 60 * pasos_por_segundo; ++paso) {
        std::vector<Bola> antes = bolas;
        for (Bola& b : bolas)
            if (b.w > 0) b.y += (b.v - G * h) * h;
        for (int k = 0; k < vueltas; ++k)
            for (int i = 0; i < BARRAS; ++i) {
                Bola &a = bolas[i], &b = bolas[i + 1];
                double p = (a.y - b.y - LARGO) / (a.w + b.w);
                a.y -= p * a.w;
                b.y += p * b.w;
            }
        for (int i = 0; i <= BARRAS; ++i) bolas[i].v = (bolas[i].y - antes[i].y) / h;
    }
    return -bolas.back().y - BARRAS * LARGO;
}
// endregion

int main() {
    std::println("pasos/s  vueltas  barras por segundo  se estira");
    for (auto [pasos, vueltas] : {std::pair{60, 10}, {600, 1}, {60, 100}, {600, 10}})
        std::println("{:7}{:9}{:20}{:9.2f} m", pasos, vueltas, pasos * vueltas * BARRAS, estirada(pasos, vueltas));
}
