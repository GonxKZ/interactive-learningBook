#include <algorithm>
#include <array>
#include <atomic>
#include <barrier>
#include <condition_variable>
#include <latch>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// region: barrera
class Barrera {
    std::mutex cerrojo;
    std::condition_variable cambio;
    const int hacen_falta;
    int llegan = 0;
    unsigned ronda = 0;

public:
    explicit Barrera(int cuantos) : hacen_falta{cuantos} {}
    void arrive_and_wait() { // el nombre que le da la biblioteca
        std::unique_lock cogido{cerrojo};
        unsigned mia = ronda;
        if (++llegan == hacen_falta) {
            llegan = 0;
            ronda++;
            cambio.notify_all();
        }
        while (ronda == mia) cambio.wait(cogido);
    }
};
// endregion

constexpr int hilos = 8, rondas = 10'000;

// Cuántas rondas llega a sacarle el más rápido al más lento.
template <class B>
int ventaja(B& barrera) {
    std::array<std::atomic<int>, hilos> por{};
    std::atomic<int> maxima = 0;
    std::vector<std::jthread> todos;
    for (int yo = 0; yo < hilos; yo++) todos.emplace_back([&, yo] {
        for (int r = 1; r <= rondas; r++) {
            por[yo] = r;
            int menos = *std::ranges::min_element(por);
            int vista = maxima;
            while (vista < r - menos &&
                   !maxima.compare_exchange_weak(vista, r - menos)) {}
            barrera.arrive_and_wait();
        }
    });
    todos.clear();
    return maxima;
}

struct Nada { void arrive_and_wait() {} };

int main() {
    // region: latch
    std::latch listos{3};
    std::array<int, 3> partes{};
    std::vector<std::jthread> cargan;
    for (int i = 0; i < 3; i++) cargan.emplace_back([&, i] {
        partes[i] = (i + 1) * 10;
        listos.count_down();
    });
    listos.wait(); // hasta que hayan llegado los tres
    std::println("{} {} {}", partes[0], partes[1], partes[2]);
    // endregion
    Barrera nuestra{hilos};
    std::barrier suya{hilos};
    Nada nada;
    std::println("ventaja máxima, sin barrera: {}", ventaja(nada));
    std::println("con la nuestra: {}", ventaja(nuestra));
    std::println("con std::barrier: {}", ventaja(suya));
}
