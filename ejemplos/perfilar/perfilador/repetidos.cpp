#include "perfil.hpp"
#include "repetidos.hpp"

int main(int argc, char**) {
    preparar();
    bool tabla = argc > 1;
    empezar(ITIMER_PROF, SIGPROF);
    long suma = 0;
    for (int vez = 0; vez < (tabla ? 6000 : 300); vez++)
        suma += tabla ? con_tabla() : con_lista();
    plegar();
    return suma == 0;
}
