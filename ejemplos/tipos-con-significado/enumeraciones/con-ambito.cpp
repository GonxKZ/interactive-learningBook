enum class Color { Rojo, Verde, Azul };
enum class Forma { Circulo, Cuadrado, Triangulo };

int main() {
    Color c = Color::Rojo;
    int n = c + 1;
    bool b = c >= Forma::Triangulo;
}
