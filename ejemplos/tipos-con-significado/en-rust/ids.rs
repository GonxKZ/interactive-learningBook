struct IdUsuario(u32);
struct IdProyecto(u32);

fn eliminar_usuario(usuario: IdUsuario) {
    println!("eliminado el usuario {}", usuario.0);
}

fn main() {
    let proyecto = IdProyecto(10);
    eliminar_usuario(proyecto);
}
