#include <functional>
#include <print>
#include <thread>

void sumar(int& total) { total += 5; }

int main() {
    int total = 0;
    { std::jthread hilo(sumar, std::ref(total)); }
    std::println("{}", total);
}
