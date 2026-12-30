#include <cerrno>
#include <cstdio>
#include <filesystem>
#include <system_error>

#include <fcntl.h>
#include <unistd.h>

// region: abrir
int abrir(const char* ruta) {
    int descriptor = ::open(ruta, O_RDONLY);
    if (descriptor < 0) throw std::system_error(errno, std::generic_category(), ruta);
    return descriptor;
}
// endregion

int main() {
    // region: de-dos-maneras
    std::error_code fallo;
    auto bytes = std::filesystem::file_size("falta.conf", fallo);
    if (fallo) {
        std::printf("%d de «%s»: %s\n", fallo.value(), fallo.category().name(), fallo.message().c_str());
        std::printf("¿no existe? %s\n", fallo == std::errc::no_such_file_or_directory ? "sí" : "no");
    } else {
        std::printf("%ju bytes\n", bytes);
    }

    try {
        ::close(abrir("falta.conf"));
    } catch (const std::system_error& e) {
        std::printf("%s (código %d)\n", e.what(), e.code().value());
    }
    // endregion
}
