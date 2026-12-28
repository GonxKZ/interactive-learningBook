// delete de un tipo sin definir
struct Ficha;
void tirar(Ficha* f) { delete f; }
struct Ficha {};
int main() {}
