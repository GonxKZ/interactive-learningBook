#include <print>

template <typename T>
bool misma_letra(T const& a, T const& b) { return a[0] == b[0]; }

int main() {
    std::println("{}", misma_letra("Ana", "Eva"));
#ifdef MARTA
    std::println("{}", misma_letra("Ana", "Marta"));
#endif
}
