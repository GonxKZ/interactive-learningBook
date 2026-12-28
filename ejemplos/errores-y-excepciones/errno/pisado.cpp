#include <cerrno>
#include <cstdio>
#include <cstring>

// region: pisado
void anotar(const char* que) {
    std::FILE* registro = std::fopen("/", "a");
    if (registro == nullptr) return;
    std::fputs(que, registro);
    std::fclose(registro);
}

void leer(const char* ruta) {
    std::FILE* archivo = std::fopen(ruta, "r");
    if (archivo == nullptr) {
        int era = errno;
        anotar("no se ha podido leer la configuración");
        std::printf("al fallar, errno valía %d: %s\n", era, std::strerror(era));
        std::printf("después de anotar, %d: %s\n", errno, std::strerror(errno));
        return;
    }
    std::fclose(archivo);
}
// endregion

int main() { leer("falta.conf"); }
