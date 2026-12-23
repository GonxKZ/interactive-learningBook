#include <atomic>
#include <print>
#include <semaphore>
#include <thread>
#include <vector>

// region: semaforo
std::counting_semaphore sitios{3};
std::atomic<int> dentro = 0, maximo = 0;

void trabaja() {
    sitios.acquire(); // la P
    int somos = ++dentro;
    int visto = maximo;
    while (visto < somos && !maximo.compare_exchange_weak(visto, somos)) {}
    std::this_thread::yield();
    --dentro;
    sitios.release(); // la V
}
// endregion

int main() {
    std::vector<std::jthread> hilos;
    for (int i = 0; i < 8; i++) hilos.emplace_back([] {
        for (int vez = 0; vez < 10'000; vez++) trabaja();
    });
    hilos.clear();
    std::println("a la vez, como mucho {}", maximo.load());
}
