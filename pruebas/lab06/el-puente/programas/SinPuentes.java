import java.nio.file.Files;
import java.nio.file.Path;
import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassVisitor;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.MethodVisitor;
import jdk.internal.org.objectweb.asm.Opcodes;

/** Copia unas clases de una carpeta a otra quitándoles los métodos puente. */
public class SinPuentes {
    public static void main(String[] argumentos) throws Exception {
        for (int i = 2; i < argumentos.length; i++) {
            ClassWriter salida = new ClassWriter(0);
            new ClassReader(Files.readAllBytes(Path.of(argumentos[0], argumentos[i])))
                .accept(new ClassVisitor(Opcodes.ASM8, salida) {
                    @Override
                    public MethodVisitor visitMethod(int acceso, String nombre, String d, String f, String[] e) {
                        return (acceso & Opcodes.ACC_BRIDGE) != 0 ? null : super.visitMethod(acceso, nombre, d, f, e);
                    }
                }, 0);
            Files.write(Path.of(argumentos[1], argumentos[i]), salida.toByteArray());
        }
    }
}
