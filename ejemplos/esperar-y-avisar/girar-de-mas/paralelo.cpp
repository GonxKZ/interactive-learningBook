// Cien trabajos cortos repartidos entre ocho hilos, y diez milisegundos
// entre uno y otro en los que solo hay uno que espera.
#include <chrono>
#include <ctime>
#include <print>
#include <thread>

int main() {
    double total = 0;
    for (int vez = 0; vez < 100; vez++) {
#pragma omp parallel for num_threads(8) reduction(+ : total)
        for (int i = 0; i < 80'000; i++) total += 1.0 / (i + 1);
        std::this_thread::sleep_for(std::chrono::milliseconds(10));
    }
    double gastado = 1e3 * std::clock() / CLOCKS_PER_SEC;
    std::println("{:5.0f} ms de procesador", gastado);
}
