int turno(int n = 1);

int main() {
    int (*otro)(int) = turno;
    return otro();
}
