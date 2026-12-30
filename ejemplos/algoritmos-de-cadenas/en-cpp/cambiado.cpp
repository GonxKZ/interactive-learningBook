#include <algorithm>
#include <cstdio>
#include <functional>
#include <string_view>

int main() {
    const std::string_view texto = "la rata y la gata";
    char patron[] = {'g', 'a', 't', 'a'};
    const std::boyer_moore_horspool_searcher buscador(patron, patron + 4);
    const auto busca = [&] {
        const std::string_view letras(patron, 4);
        const auto donde = std::search(texto.begin(), texto.end(), buscador);
        std::printf("%.4s: con find, %2zu; con el buscador, ", patron, texto.find(letras));
        if (donde == texto.end()) std::puts("no está");
        else std::printf("%td\n", donde - texto.begin());
    };
    busca();
    patron[0] = 'r';                 // el patrón es ahora «rata», y el buscador es el mismo
    busca();
}
