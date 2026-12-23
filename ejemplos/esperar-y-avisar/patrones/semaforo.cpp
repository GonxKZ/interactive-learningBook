#include <condition_variable>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// region: semaforo
class Semaforo {
    std::mutex cerrojo;
    std::condition_variable subio;
    int valor;

public:
    explicit Semaforo(int empieza) : valor{empieza} {}
    void acquire() { // la P
        std::unique_lock cogido{cerrojo};
        while (valor == 0) subio.wait(cogido);
        valor--;
    }
    void release() { // la V
        std::unique_lock cogido{cerrojo};
        valor++;
        subio.notify_one();
    }
};
// endregion

int main() {
    Semaforo libre{1};
    long suma = 0;
    std::vector<std::jthread> hilos;
    for (int i = 0; i < 4; i++) hilos.emplace_back([&] {
        for (int vez = 0; vez < 100'000; vez++) {
            libre.acquire();
            suma++;
            libre.release();
        }
    });
    hilos.clear();
    std::println("{}", suma);
}
