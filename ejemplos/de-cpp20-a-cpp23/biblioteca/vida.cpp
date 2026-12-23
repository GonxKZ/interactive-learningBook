#include <memory>

// region: vida
struct Cabecera {
    int version;
    int tamano;
};

const Cabecera *mira(const char *bytes) { return std::start_lifetime_as<Cabecera>(bytes); }
// endregion
