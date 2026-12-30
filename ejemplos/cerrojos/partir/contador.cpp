// Un contador que cada hilo lleva por su cuenta y apunta de vez en cuando.
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// region: contador
struct Aproximado {
    const long umbral = 1;
    std::mutex cerrojo = {};
    long total = 0, veces = 0; // se tocan con el cerrojo cogido

    void apunta(long& mio) {
        std::lock_guard mientras{cerrojo};
        total += mio;
        veces++;
        mio = 0;
    }
    void suma(long& mio) {
        if (++mio == umbral) apunta(mio);
    }
};
// endregion

void fila(long umbral) {
    Aproximado contador{umbral};
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < 4; h++)
            hilos.emplace_back([&] {
                long mio = 0;
                for (int i = 0; i < 1'000'000; i++) contador.suma(mio);
            });
    }
    std::println("{:6}{:10}{:10}{:8}", umbral, contador.veces,
                 contador.total, 4'000'000 - contador.total);
}

int main() {
    std::println("{:>6}{:>10}{:>10}{:>8}", "umbral", "cerrojos",
                 "dice", "faltan");
    for (long umbral : {1, 7, 64, 1024, 30'000}) fila(umbral);
}
