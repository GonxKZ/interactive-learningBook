// Un hilo cuenta negativos en una lista que no tiene ninguno. El otro
// suma en `total`. En el programa, el primero no escribe nunca `total`.
#include <array>
#include <print>
#include <thread>

extern int total;
void cuenta(const short* lista, int cuantos);
void suma_uno();

int main() {
    constexpr int veces = 10'000'000;
    std::array<short, 16> positivos{};
    std::jthread cuenta_hilo{[&](std::stop_token para) {
        while (!para.stop_requested()) cuenta(positivos.data(), 16);
    }};
    for (int i = 0; i < veces; i++) suma_uno();
    cuenta_hilo.request_stop();
    cuenta_hilo.join();
    std::println("{} de {}", total, veces);
}
