#include "informe.hpp"
#include "perfil.hpp"

// region: main
int main(int argc, char**) {
    preparar();
    empezar(ITIMER_PROF, SIGPROF, argc > 1);
    long palabras = 0;
    for (int vez = 0; vez < 1000; vez++) palabras += informe();
    plegar();
    return palabras == 0;
}
// endregion
