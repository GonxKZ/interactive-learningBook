#include <atomic>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// region: cerrojo
class Cerrojo {
    std::atomic<bool> ocupado{false};

  public:
    void lock() {
        while (ocupado.exchange(true, std::memory_order_acquire)) {}
    }
    void unlock() { ocupado.store(false, std::memory_order_release); }
};
// endregion

// region: usarlo
int main() {
    Cerrojo cerrojo;
    long sumas = 0, restas = 0;
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < 4; h++)
            hilos.emplace_back([&] {
                for (int i = 0; i < 1'000'000; i++) {
                    std::lock_guard mientras{cerrojo};
                    sumas = sumas + 1;
                    restas = restas - 1;
                }
            });
    }
    std::println("{} y {}", sumas, restas);
}
// endregion
