#include <memory>

struct Personaje {
    int nombre, vida;
};

// region: vida
int vida(Personaje* const& p) { return p->vida; }
int vida(const std::unique_ptr<Personaje>& p) { return p->vida; }
int vida(const std::shared_ptr<Personaje>& p) { return p->vida; }
// endregion
