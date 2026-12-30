// Ocho hilos suman en casillas al azar de una tabla. Se cuenta cuántas
// veces encuentran el cerrojo cogido, según en cuántos se reparta.
#include <atomic>
#include <mutex>
#include <print>
#include <random>
#include <thread>
#include <vector>

constexpr int casillas = 4096, vueltas = 100'000;

// region: tabla
template <int cerrojos>
struct Tabla {
    struct alignas(64) Cerrojo { std::mutex m; };
    Cerrojo cerrojo[cerrojos];
    long casilla[casillas] = {};

    bool suma(unsigned cual) { // dice si ha podido
        std::unique_lock suyo{cerrojo[cual % cerrojos].m,
                              std::try_to_lock};
        if (!suyo) return false;
        for (int i = 0; i < 200; i++) asm volatile(""); // algo que hacer
        casilla[cual] = casilla[cual] + 1;
        return true;
    }
};
// endregion

template <int cerrojos>
void fila() {
    static Tabla<cerrojos> tabla;
    std::atomic<long> puede = 0;
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < 8; h++)
            hilos.emplace_back([&, h] {
                std::minstd_rand azar(h + 1);
                long mias = 0; // si está cogido, prueba con otra casilla
                for (int i = 0; i < vueltas; i++)
                    mias += tabla.suma(azar() % casillas);
                puede += mias;
            });
    }
    std::println("{:3} cerrojos: cogido {:4.1f} de cada 100", cerrojos,
                 100 - 100.0 * puede / (8.0 * vueltas));
}

int main() {
    fila<1>();
    fila<4>();
    fila<16>();
    fila<64>();
    fila<256>();
}
