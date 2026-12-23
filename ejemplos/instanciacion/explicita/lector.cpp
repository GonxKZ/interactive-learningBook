#include "oculta.hpp"
#include <print>

int main() {
    double notas[] = {7, 9, 5};
    std::println("{}", media(notas, 3));
#ifdef ENTEROS
    int fichas[] = {7, 9, 5};
    std::println("{}", media(fichas, 3));
#endif
}
