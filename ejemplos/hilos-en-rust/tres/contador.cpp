#include <iostream>
#include <thread>
#include <vector>

int main() {
    int total = 0;
    {
        std::vector<std::jthread> hilos;
        for (int i = 0; i < 4; ++i) {
            hilos.emplace_back([&total] {
                for (int n = 0; n < 1'000'000; ++n) ++total;
            });
        }
    }
    std::cout << total << '\n';
}
