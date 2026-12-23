#include <cstdlib>
#include <print>
#include <vector>

int main() {
    std::vector notas{5, 3, 9, 1};
    std::qsort(notas.data(), notas.size(), sizeof(int),
               [](void const* a, void const* b) {
                   int x = *static_cast<int const*>(a);
                   int y = *static_cast<int const*>(b);
                   return (x > y) - (x < y);
               });
    std::println("{}", notas);
}
