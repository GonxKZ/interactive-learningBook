struct Aparato { int peso = 1; };
struct Motor : Aparato {};
struct Radio : Aparato {};
struct Nave : Motor, Radio {};
struct Espia : private Aparato {};

int main() {
    Espia espia;
    Aparato* con_molde = (Aparato*)&espia;
    Aparato* con_nombre = static_cast<Aparato*>(&espia);

    Nave nave;
    Aparato* cual = (Aparato*)&nave;
    return con_molde->peso + con_nombre->peso + cual->peso;
}
