#include "fuerzas.hpp"

// region: protegido
class Observador {
public:
    void avisa() { al_avisar(); }

protected:
    ~Observador() = default;

private:
    virtual void al_avisar() = 0;
};

void suelta(Observador* o) { delete o; }
// endregion
