#include <cstdio>
#include <memory>

// region: tipos
struct Cerrar {
    void operator()(FILE* f) const noexcept { std::fclose(f); }
};
using Con_funcion = std::unique_ptr<FILE, int (*)(FILE*)>;
using Con_clase = std::unique_ptr<FILE, Cerrar>;
// endregion

int main() {
    // region: medir
    std::printf("int*                             %zu\n", sizeof(int*));
    std::printf("unique_ptr<int>                  %zu\n", sizeof(std::unique_ptr<int>));
    std::printf("unique_ptr<FILE, int(*)(FILE*)> %zu\n", sizeof(Con_funcion));
    std::printf("unique_ptr<FILE, Cerrar>         %zu\n", sizeof(Con_clase));
    std::printf("shared_ptr<int>                 %zu\n", sizeof(std::shared_ptr<int>));
    std::printf("weak_ptr<int>                   %zu\n", sizeof(std::weak_ptr<int>));
    // endregion
}
