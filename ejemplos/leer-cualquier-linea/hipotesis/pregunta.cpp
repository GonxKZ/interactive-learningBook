#include <vector>

template <typename T> struct Ver;

int main() {
    std::vector v{1, 2, 3};
    std::vector copia{v.begin(), v.end()};
    Ver<decltype(copia)> tipo;
}
