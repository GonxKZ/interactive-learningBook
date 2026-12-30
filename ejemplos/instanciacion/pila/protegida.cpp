#include <algorithm>
#include <iterator>
#include <list>

template <typename It>
void ordenar(It desde, It hasta) {
    static_assert(std::random_access_iterator<It>, "ordenar necesita saltar a cualquier posición");
    std::sort(desde, hasta);
}

void prueba(std::list<int>& notas) { ordenar(notas.begin(), notas.end()); }
