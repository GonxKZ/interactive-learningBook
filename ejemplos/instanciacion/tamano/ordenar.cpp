#include <algorithm>
#include <vector>

template <int N>
struct Ficha {
    int clave;
    bool operator<(Ficha const& otra) const { return clave < otra.clave; }
};

template <int N>
void ordenar(std::vector<Ficha<N>>& fichas) { std::sort(fichas.begin(), fichas.end()); }

template void ordenar(std::vector<Ficha<1>>&);
#ifdef OCHO
template void ordenar(std::vector<Ficha<2>>&);
template void ordenar(std::vector<Ficha<3>>&);
template void ordenar(std::vector<Ficha<4>>&);
template void ordenar(std::vector<Ficha<5>>&);
template void ordenar(std::vector<Ficha<6>>&);
template void ordenar(std::vector<Ficha<7>>&);
template void ordenar(std::vector<Ficha<8>>&);
#endif
