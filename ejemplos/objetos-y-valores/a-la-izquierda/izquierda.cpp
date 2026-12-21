#include <print>

int main() {
    int a = 5, b = 3;
    int j = 0, k = 0;
    (a > b ? j : k) = 10;
    std::println("j = {}, k = {}", j, k);
}
