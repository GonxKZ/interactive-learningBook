#include <algorithm>
#include <list>
#include <ranges>
#include <set>
#include <unordered_set>

// Un punto del plano. No dice cómo se ordenan dos puntos ni cómo se resumen en un número.
struct Punto {
    int x;
    int y;
};

int main() {
    std::set<Punto> visitados;
    visitados.insert(Punto{1, 2});

    std::unordered_set<Punto> vistos;
    vistos.insert(Punto{3, 4});

    std::list<int> pendientes{3, 1, 2};
    std::ranges::sort(pendientes);
}
