struct Aviso {
    ~Aviso();
};
struct Fallo {};
int a_numero(const char* letras);
void anotar();

int leer_puerto(const char* letras) {
    Aviso aviso;
    try {
        return a_numero(letras);
    } catch (const Fallo&) {
        anotar();
        return 80;
    }
}
