#include <vector>

long con_iterador(std::vector<int> const& v) {
    long total = 0;
    for (auto i = v.begin(); i != v.end(); ++i) total += *i;
    return total;
}

long con_puntero(int const* i, int const* fin) {
    long total = 0;
    for (; i != fin; ++i) total += *i;
    return total;
}
