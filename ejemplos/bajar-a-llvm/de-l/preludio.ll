; Lo que va delante de todos los programas. Está escrito a mano.
@l_presupuesto = external global i64
@l_radio = internal constant double 1.0
@l_lado = internal constant double 100.0
@l_cierto = private constant { i64, [6 x i8] } { i64 6, [6 x i8] c"cierto" }
@l_falso = private constant { i64, [5 x i8] } { i64 5, [5 x i8] c"falso" }

; Están en C, en `l_rt.c`.
declare void @l_error(i32, i32, i32) cold noreturn
declare i32 @l_ejecuta(ptr, ptr)
declare void @l_empieza()
declare ptr @l_reserva(i64)
declare void @l_escribe(ptr, i32, i32)
declare ptr @l_une(ptr, ptr, i32, i32)
declare zeroext i1 @l_iguales(ptr, ptr, i32, i32)
declare ptr @l_texto_e(i64)
declare ptr @l_texto_n(double)

; Son de LLVM. Cada una acaba en una o dos instrucciones del procesador.
declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.ssub.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)
declare i64 @llvm.smin.i64(i64, i64)
declare i64 @llvm.smax.i64(i64, i64)
declare double @llvm.sqrt.f64(double)
declare double @llvm.floor.f64(double)
declare double @llvm.fabs.f64(double)
declare double @llvm.minimum.f64(double, double)
declare double @llvm.maximum.f64(double, double)

; region: gasta
define internal void @l_gasta(i32 %linea, i32 %columna) alwaysinline {
  %quedan = load i64, ptr @l_presupuesto
  %ninguna = icmp eq i64 %quedan, 0
  br i1 %ninguna, label %agotado, label %sigue
sigue:
  %menos = sub i64 %quedan, 1
  store i64 %menos, ptr @l_presupuesto
  ret void
agotado:
  call void @l_error(i32 4, i32 %linea, i32 %columna)
  unreachable
}
; endregion

; De `Num` a `Ent`. Con `nan`, ninguna de las dos comparaciones se cumple.
define internal i64 @l_ent(double %x, i32 %linea, i32 %columna) alwaysinline {
  %1 = fcmp oge double %x, 0xC3E0000000000000
  %2 = fcmp olt double %x, 0x43E0000000000000
  %3 = and i1 %1, %2
  br i1 %3, label %cabe, label %no_cabe
cabe:
  %4 = fptosi double %x to i64
  ret i64 %4
no_cabe:
  call void @l_error(i32 3, i32 %linea, i32 %columna)
  unreachable
}
