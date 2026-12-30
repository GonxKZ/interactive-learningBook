class Marcador {
    int puntos_ = 0;

public:
    int puntos() const {
        ++puntos_;
        return puntos_;
    }
};
