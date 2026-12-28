#include <print>
#include <vector>

template <typename T>
struct ListaDe {
    using tipo = std::vector<T>;
};

template <>
struct ListaDe<bool> {
    using tipo = std::vector<char>;
};

template <typename T>
using Lista = typename ListaDe<T>::tipo;

int main() {
    Lista<int> notas{7, 9, 4};
    Lista<bool> aprobadas{true, true, false};
    bool primera = aprobadas.front();
    std::println("{} {}", notas.size(), primera);
}
