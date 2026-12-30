enum class Color { Rojo, Verde, Azul, Negro };

int luz(Color c) {
    switch (c) {
        case Color::Rojo: return 30;
        case Color::Verde: return 59;
        case Color::Azul: return 11;
    }
    return 0;
}
