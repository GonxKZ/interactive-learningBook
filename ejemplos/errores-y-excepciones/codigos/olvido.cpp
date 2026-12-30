#include <cstdio>
#include <fstream>

// region: declaracion
#ifdef CON_MARCA
enum class [[nodiscard]] Fallo { ninguno, no_se_abre };
#else
enum class Fallo { ninguno, no_se_abre };
#endif

Fallo leer_puerto(const char* ruta, int& puerto) {
    std::ifstream archivo(ruta);
    if (!archivo) return Fallo::no_se_abre;
    archivo >> puerto;
    return Fallo::ninguno;
}
// endregion

int main() {
    // region: usar
    int puerto = 0;
    leer_puerto("falta.conf", puerto);
    std::printf("escuchando en el puerto %d\n", puerto);
    // endregion
}
