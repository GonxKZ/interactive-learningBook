class Marcador {
public:
    Marcador& sumar(int puntos) & {
        puntos_ += puntos;
        return *this;
    }

private:
    int puntos_ = 0;
};

int main() {
    Marcador marcador;
    marcador.sumar(3).sumar(2);
    Marcador{}.sumar(3);
}
