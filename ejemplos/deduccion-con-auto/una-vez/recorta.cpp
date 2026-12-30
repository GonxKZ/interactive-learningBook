#include <print>

int main() {
    auto total = 0;
    for (double precio : {1.5, 2.5, 3.5}) total += precio;
    std::println("{}", total);
}
