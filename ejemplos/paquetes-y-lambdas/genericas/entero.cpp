#include <concepts>

int main() {
    auto mitad = []<std::integral T>(T n) { return n / 2; };
    return mitad(2.5);
}
