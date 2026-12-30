#include <string>

struct Cabecera {
    char tipo;
    long largo;
    char fin;
};

constexpr std::string aviso(int ocupa) {
    std::string cifras;
    for (; ocupa > 0; ocupa /= 10) cifras.insert(0, 1, '0' + ocupa % 10);
    return "la cabecera ocupa " + cifras + " bytes y caben 16";
}

static_assert(sizeof(Cabecera) <= 16, aviso(sizeof(Cabecera)));
