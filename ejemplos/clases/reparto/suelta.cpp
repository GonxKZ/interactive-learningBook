#include "suelta.hpp"

int gramos(Fraccion de_un_kilo) {
    return 1000 * de_un_kilo.num / de_un_kilo.den;
}

void repartir(Fraccion& f, int entre) {
    f.den = f.den * entre;
}

int confirmados(int dia) {
    return dia == 1 ? 3 : 0;
}
