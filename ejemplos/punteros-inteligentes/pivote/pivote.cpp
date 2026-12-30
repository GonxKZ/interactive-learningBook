#include <iostream>
#include <iterator>
#include <memory>

// region: algoritmo
// Cuántos elementos son menores que el del medio.
template <class It>
int menores(It primero, It ultimo) {
    typename std::iterator_traits<It>::value_type medio = primero[(ultimo - primero) / 2];
    int cuantos = 0;
    for (; primero != ultimo; ++primero)
        if (primero->get() && **primero < *medio) ++cuantos;
    return cuantos;
}
// endregion

int main() {
    // region: usar
    std::auto_ptr<int> v[3];
    for (int i = 0; i < 3; ++i) v[i].reset(new int(i + 1));
    std::cout << menores(v, v + 3) << " menores que el del medio\n";
    for (int i = 0; i < 3; ++i)
        if (v[i].get()) std::cout << *v[i] << ' ';
        else std::cout << "nada ";
    std::cout << '\n';
    // endregion
}
