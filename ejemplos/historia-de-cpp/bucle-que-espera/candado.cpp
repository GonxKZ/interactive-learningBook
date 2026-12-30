#include <cstdio>
#include <mutex>
#include <vector>

using Candado = std::lock_guard<std::mutex>;
std::mutex p;  // la puerta

std::vector<int> notas(const Candado&) { return {7, 4, 9}; }

int main() {
    for (int n : notas(Candado(p))) {
        Candado otro(p);
        std::printf("%d\n", n);
    }
}
