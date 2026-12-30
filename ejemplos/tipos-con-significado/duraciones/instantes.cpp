#include <chrono>

int main() {
    auto antes = std::chrono::steady_clock::now();
    auto ahora = std::chrono::steady_clock::now();
    auto pasado = ahora - antes;   // un tiempo
    auto absurdo = ahora + antes;
}
