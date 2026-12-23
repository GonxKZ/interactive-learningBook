#include <algorithm>
#include <print>
#include <vector>

// region: pequenas
constexpr int donde() {
    if consteval {
        return 1;  // al compilar
    } else {
        return 2;  // al ejecutar
    }
}

struct Menor {
    static bool operator()(int a, int b) { return a < b; }  // no usa ningún objeto, y ya no recibe uno
};

struct Matriz {
    int datos[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int &operator[](int fila, int columna) { return datos[fila][columna]; }
};

int main() {
    constexpr int antes = donde();
    int ahora = donde();
    std::println("donde: {} y {}", antes, ahora);

    std::vector<int> lista{3, 1, 2};
    std::ranges::sort(lista, Menor{});
    std::println("ordenada: {}", lista);

    Matriz m;
    std::println("m[1, 2]: {}", m[1, 2]);
}
// endregion
