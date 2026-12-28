template <typename T>
struct Etiqueta {
    int ancho = 10;
};

int usar() { return Etiqueta<bool>{}.ancho; }

template <>
struct Etiqueta<bool> {
    int ancho = 2;
};
