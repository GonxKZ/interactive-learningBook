void mirar(const int*) {}
void mirar(volatile int*) {}

int main() {
    int edad = 30;
    mirar(&edad);
}
