template <class T> struct Muestra;

int datos[3]{4, 6, 8};
auto& b = datos;

Muestra<decltype(b)> tipo_de_b;
