#include <algorithm>
#include <print>

constexpr int PASO = 10;    // ms de juego que avanza un paso
constexpr int DIBUJAR = 4;  // ms que se tarda en dibujar

// Lo que duran los primeros fotogramas si calcular un paso cuesta «coste» ms.
void fotogramas(int coste, int tope) {
    int dura = PASO + DIBUJAR, acumulado = 0;
    std::print("{:2} ms por paso:", coste);
    for (int i = 0; i < 12; i++) {
        acumulado += std::min(dura, tope);
        int pasos = acumulado / PASO;
        acumulado %= PASO;
        dura = pasos * coste + DIBUJAR;
        std::print(" {:3}", dura);
    }
    std::println("");
}

int main(int argc, char**) {
    int tope = argc > 1 ? 50 : 1'000'000;
    for (int coste : {5, 8, 9, 12}) fotogramas(coste, tope);
}
