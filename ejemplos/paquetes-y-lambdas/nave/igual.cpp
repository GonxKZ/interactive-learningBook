struct Nave {
    int vida = 100;
    auto leer() { return [=] { return vida; }; }
};

int main() { return Nave{}.leer()(); }
