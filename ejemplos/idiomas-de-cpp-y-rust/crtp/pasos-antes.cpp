// region: antes
class Chispero {
public:
    Chispero& que_dure(float s) { vida = s; return *this; }

protected:
    float vida = 1;
};

class ConTextura : public Chispero {
public:
    ConTextura& pintada(const char* t) { textura = t; return *this; }

private:
    const char* textura = nullptr;
};

void prepara(ConTextura& receta) {
    receta.que_dure(2).pintada("humo.png");
}
// endregion
