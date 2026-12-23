#include <vector>

struct Textura;
struct Camara;
struct Informe;
struct Particula;

class Escena {
public:
    Escena();
    ~Escena();
    Escena(const Escena&) = delete;
    Escena& operator=(const Escena&) = delete;
    void mirar_desde(const Camara& camara);
    Informe resumir() const;

private:
    Textura* fondo;
    std::vector<Particula> particulas;
};
