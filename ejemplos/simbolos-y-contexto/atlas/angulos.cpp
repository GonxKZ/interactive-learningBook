#include <print>
#include <vector>

struct Caja {
    template <int N>
    int multiplicar(int n) {
        return N * n;
    }
};

template <typename T>
int triple(T caja, int n) {
    return caja.template multiplicar<3>(n);
}

int main() {
    std::println("{} {}", 2 < 3, 2 > 3);
    std::println("{} {}", 1 << 4, 40 >> 2);
    std::vector<std::vector<int>> tablero(8, std::vector<int>(8));
    std::println("{}", tablero.size());
    std::println("{}", triple(Caja{}, 5));
}
