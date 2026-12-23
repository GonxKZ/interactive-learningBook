struct Motor;

Motor* guardado = nullptr;

int main() {
    Motor motor;
    int cuanto = sizeof(Motor);
    guardado->potencia = 3;
    guardado++;
}
