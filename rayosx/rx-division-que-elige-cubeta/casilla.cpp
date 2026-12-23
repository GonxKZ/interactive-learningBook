#include <cstddef>
#include <unordered_map>

std::size_t con_mascara(std::size_t k, std::size_t casillas) {
    return k & (casillas - 1);
}

std::size_t con_division(std::size_t k, std::size_t casillas) {
    return k % casillas;
}

bool esta(const std::unordered_map<long, long>& tabla, long k) {
    return tabla.contains(k);
}
