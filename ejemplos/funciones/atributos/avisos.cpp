[[nodiscard]] int restar(int a, int b);
[[nodiscard("si falla, la partida se pierde")]] bool guardar();
[[deprecated("usa restar")]] int quitar(int a, int b);
[[nodicard]] int sumar(int a, int b);
[[taller::rapido]] int doblar(int n);

void jugar() {
    restar(3, 2);
    guardar();
    quitar(3, 2);
    sumar(3, 2);
}
