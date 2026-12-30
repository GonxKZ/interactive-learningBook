#include <algorithm>
#include <print>
#include <string>
#include <utility>
#include <vector>

template <std::random_access_iterator I>
std::pair<I, I> deslizar(I primero, I ultimo, I destino) {
    if (destino < primero)
        return {destino, std::rotate(destino, primero, ultimo)};
    if (ultimo < destino)
        return {std::rotate(primero, ultimo, destino), destino};
    return {primero, ultimo};
}

int main() {
    std::vector<std::string> lista{"Ana", "Bea", "Cleo", "Dani",
                                   "Eva", "Fran", "Gema"};
    auto p = lista.begin();
    auto [desde, hasta] = deslizar(p + 4, p + 6, p + 1);
    std::println("{}", lista);
    std::println("{} {}", desde - p, hasta - p);
}
