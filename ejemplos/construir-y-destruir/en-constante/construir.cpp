#include <memory>
#include <string>

// region: fases
constexpr int cuatro_fases() {
    std::allocator<std::string> asignador;
    std::string* sitio = asignador.allocate(1);
    std::construct_at(sitio, "hola");
    int letras = static_cast<int>(sitio->size());
    std::destroy_at(sitio);
    asignador.deallocate(sitio, 1);
    return letras;
}

static_assert(cuatro_fases() == 4);
// endregion

#ifdef SIN_DESTRUIR
constexpr int se_olvida() {
    std::allocator<int> asignador;
    int* sitio = asignador.allocate(1);
    std::construct_at(sitio, 3);
    return *sitio;
}

static_assert(se_olvida() == 3);
#endif

#ifdef ANTES_DE_CONSTRUIR
constexpr int se_adelanta() {
    std::allocator<int> asignador;
    int* sitio = asignador.allocate(1);
    int leido = *sitio;
    asignador.deallocate(sitio, 1);
    return leido;
}

static_assert(se_adelanta() == 0);
#endif

int main() {}
