struct Motor {
    int girar(double vueltas) const;
};

int main() {
    int (Motor::*metodo)(double) const = &Motor::girar;
    Motor motor;
    return motor.*metodo(3.5);
}
