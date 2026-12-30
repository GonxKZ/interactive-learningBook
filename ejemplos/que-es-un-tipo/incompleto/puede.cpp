struct Motor;

Motor* guardado = nullptr;
Motor crear();
void arrancar(Motor& motor);

int main() {
    return sizeof(guardado) == 8 ? 0 : 1;
}
