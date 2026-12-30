#include <array>
#include <print>

int main() {
    std::array todos{7, 9, 4};
    std::println("{}", todos.size());
#ifdef MITAD
    std::array<int> mitad{7, 9, 4};
#endif
}
