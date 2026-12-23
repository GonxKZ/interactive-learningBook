#include <mutex>
#include <string>
#include <type_traits>

// region: turno
struct Turno {
    std::string nombre;
    std::mutex cerrojo{};
};

static_assert(!std::is_copy_constructible_v<Turno>);

int main() {
    Turno uno{"uno"};
#ifdef COPIANDO
    Turno otro = uno;
#endif
}
// endregion
