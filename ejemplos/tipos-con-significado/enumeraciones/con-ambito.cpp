enum class Dificultad { Facil, Normal, Dificil };
enum class Puerta { Cerrada, Entornada, Abierta };

int main() {
    Dificultad d = Dificultad::Normal;
    int n = d + 1;
    bool b = d >= Puerta::Abierta;
}
