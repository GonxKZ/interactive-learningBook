#pragma once
// La clase de siempre, con el interior escondido. Lo único que cambia de
// una versión a otra está en el .cpp.
class Emisor {
public:
    Emisor();
    Emisor(const Emisor&) = delete;
    Emisor& operator=(const Emisor&) = delete;
    ~Emisor();
    int vivas() const;

private:
    struct Dentro;
    Dentro* d;
};
