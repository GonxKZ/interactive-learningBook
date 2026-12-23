#include <atomic>
#include <print>
#include <thread>
#include <vector>

// region: cuenta-atras
class CuentaAtras { // lo que hace std::latch
    std::atomic<int> faltan;

public:
    explicit CuentaAtras(int cuantos) : faltan{cuantos} {}
    void count_down() {
        if (faltan.fetch_sub(1, std::memory_order_acq_rel) == 1)
            faltan.notify_all();
    }
    void wait() const {
        int quedan = faltan.load(std::memory_order_acquire);
        while (quedan != 0) {
            faltan.wait(quedan, std::memory_order_acquire);
            quedan = faltan.load(std::memory_order_acquire);
        }
    }
};
// endregion

int main() {
    CuentaAtras cuenta{5};
    std::atomic<int> hechas = 0;
    std::vector<std::jthread> hilos;
    for (int i = 0; i < 5; i++) hilos.emplace_back([&] {
        hechas.fetch_add(1, std::memory_order_relaxed);
        cuenta.count_down();
    });
    cuenta.wait();
    std::println("hechas {} de 5", hechas.load(std::memory_order_relaxed));
}
