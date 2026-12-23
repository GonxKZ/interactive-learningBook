#include <print>

int main() {
    int acumulado = 0, tic = 0;  // el tiempo, en 1/2100 de segundo
    double antes = 0;
    std::println("imagen  último tic  entre dos  avanza");
    for (int imagen = 1; imagen <= 12; imagen++) {
        acumulado += 35;
        if (acumulado >= 60) {
            acumulado -= 60;
            tic++;
        }
        double parte = acumulado / 60.0;
        // La bola de fuego avanza 10 unidades en cada tic.
        double visto = tic == 0 ? 0 : 10 * (tic - 1 + parte);
        std::println("{:4} {:11} {:10.2f} {:8.2f}", imagen, 10 * tic, visto, visto - antes);
        antes = visto;
    }
}
