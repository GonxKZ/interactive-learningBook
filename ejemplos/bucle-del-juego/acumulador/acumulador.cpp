#include <print>

int main() {
    // En 1/2100 de segundo, que cabe un número entero de veces en los dos ritmos.
    constexpr int imagen = 35;  // 1/60 s
    constexpr int paso = 60;    // 1/35 s
    int acumulado = 0;
    std::println("imagen  llega   pasos  queda   fracción");
    for (int i = 1; i <= 12; i++) {
        acumulado += imagen;
        int llega = acumulado, pasos = 0;
        while (acumulado >= paso) {
            acumulado -= paso;
            pasos++;
        }
        std::println("{:4} {:7} {:6} {:7}   {:.3f}", i, llega, pasos, acumulado,
                     static_cast<double>(acumulado) / paso);
    }
}
