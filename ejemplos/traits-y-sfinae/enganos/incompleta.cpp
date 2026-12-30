#include <type_traits>

struct Carta;  // Se sabe que existe, y nada más.
#ifdef ANTES
bool antes = std::is_copy_constructible_v<Carta>;
#endif

struct Carta {
    int paginas;
};
static_assert(std::is_copy_constructible_v<Carta>);
