struct motor;

struct motor *motor_crea(float gravedad);
float motor_caida(const struct motor *m, float segundos);
void motor_destruye(struct motor *m);
