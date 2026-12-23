#include <functional>
#include <print>
#include <vector>

int main() {
    int casa = 10, visita = 20;
    std::vector<std::reference_wrapper<int>> marcadores{casa, casa, visita};

    marcadores[0].get() = 11;
    marcadores[1] = visita;
    for (int n : marcadores) std::print("{} ", n);
    std::println("| {} {}", casa, visita);
}
