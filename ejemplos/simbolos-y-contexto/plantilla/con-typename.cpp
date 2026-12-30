#include <print>
#include <vector>

template <typename C>
void recorrer(C& caja) {
    typename C::iterator * q = nullptr;
    std::println("{} {}", caja.size(), q == nullptr);
}

int main() {
    std::vector<int> notas{5, 8};
    recorrer(notas);
}
