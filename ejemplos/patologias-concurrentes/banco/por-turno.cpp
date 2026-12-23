// Las mismas dos transferencias, una detrás de otra. No se pueden
// quedar esperando, porque nunca hay dos hilos a la vez.
#include <mutex>
#include <print>
#include <thread>

std::mutex ana, luis;

int main() {
    std::jthread{[] {
        std::lock_guard primera{ana};
        std::lock_guard segunda{luis};
    }}.join();
    std::jthread{[] {
        std::lock_guard primera{luis};
        std::lock_guard segunda{ana};
    }}.join();
    std::println("ha acabado");
}
