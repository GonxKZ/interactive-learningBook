#include <cstdio>

extern "C" {
#include "textos.h"
}

int main() {
    char *texto = describe(3);
    std::puts(texto);
    delete[] texto;  // lo pidió malloc
}
