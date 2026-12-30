#include <cmath>
#include <print>
#include <string_view>
#include "pila.hpp"

// region: paso
void paso_en_caliente(std::vector<Disco>& pila, int vueltas) {
    for (Disco& d : pila) d.v -= G * H;
    for (int i = 0; i < std::ssize(pila); ++i) {
        if (!tocan(pila, i)) pila[i].suma = 0;
        aplicar(pila, i, pila[i].suma);
    }
    for (int k = 0; k < vueltas; ++k)
        for (int i = 0; i < std::ssize(pila); ++i)
            if (tocan(pila, i)) resolver(pila, i);
    for (Disco& d : pila) d.y += d.v * H;
}
// endregion

double alto(const std::vector<Disco>& pila) { return pila.back().y + 0.5; }

void torre() {
    std::println("vueltas   en frío   en caliente");
    for (int vueltas : {1, 2, 4, 10}) {
        std::vector<Disco> frio = apilar(10), caliente = apilar(10);
        for (int k = 0; k < 600; ++k) {
            paso(frio, vueltas);
            paso_en_caliente(caliente, vueltas);
        }
        std::println("{:7}{:8.2f} m{:12.2f} m", vueltas, alto(frio), alto(caliente));
    }
}

// region: quitar
void quitar_el_peso(bool olvidar) {
    std::vector<Disco> pila = apilar(5);
    pila.back().w = 1.0 / 100;
    for (int k = 0; k < 600; ++k) paso_en_caliente(pila, 4);
    pila.pop_back();
    if (olvidar)
        for (Disco& d : pila) d.suma = 0;

    double antes = alto(pila), salta = antes;
    for (int k = 0; k < 120; ++k) {
        paso_en_caliente(pila, 4);
        salta = std::max(salta, alto(pila));
    }
    std::println("{}: de {:.2f} m a {:.2f} m", olvidar ? "si se olvida" : "tal cual    ", antes, salta);
}
// endregion

// region: alta
void torre_de_32() {
    std::vector<Disco> pila = apilar(32);
    std::println("segundo   mide      el de abajo sostiene");
    for (int k = 1; k <= 600; ++k) {
        paso_en_caliente(pila, 10);
        if (k == 60 || k == 120 || k == 300 || k == 600)
            std::println("{:7}{:8.2f} m{:13.0f} % de su peso", k / 60, alto(pila), 100 * pila[0].suma / (32 * G * H));
    }
}
// endregion

// El primer paso desde el que los dos contactos se quedan ya siempre a menos de un 5 %.
void asentarse() {
    std::println("el de arriba pesa    pasos de diez vueltas");
    for (double r : {5.0, 10.0, 20.0}) {
        std::vector<Disco> dos = apilar(2);
        dos[1].w = 1 / r;
        int desde = 1;
        for (int k = 1; k <= 600; ++k) {
            paso_en_caliente(dos, 10);
            bool bien = std::abs(dos[1].suma / (r * G * H) - 1) <= 0.05 &&
                        std::abs(dos[0].suma / ((r + 1) * G * H) - 1) <= 0.05;
            if (!bien) desde = k + 1;
        }
        std::println("{:12} veces{:24}", r, desde);
    }
}

int main(int argc, char** argv) {
    std::string_view modo = argc > 1 ? argv[1] : "torre";
    if (modo == "torre") torre();
    if (modo == "alta") torre_de_32();
    if (modo == "asentarse") asentarse();
    if (modo == "quitar") {
        quitar_el_peso(false);
        quitar_el_peso(true);
    }
}
