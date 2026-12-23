#include <print>
#include <type_traits>
#include <vector>

template <typename T>
void escalar(std::vector<T>& notas, T cuanto) {
    for (T& nota : notas) nota *= cuanto;
}

template <typename T>
void escalar_bien(std::vector<T>& notas, std::type_identity_t<T> cuanto) {
    for (T& nota : notas) nota *= cuanto;
}

int main() {
    std::vector notas{7.5, 9.0};
    escalar_bien(notas, 2);
    std::println("{}", notas);
#ifdef MAL
    escalar(notas, 2);
#endif
}
