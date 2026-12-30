target triple = "nvptx64-nvidia-cuda"

; region: mayor
define i64 @mayor(i64 %a, i64 %b) {
  %gana.a = icmp sgt i64 %a, %b
  %cual = select i1 %gana.a, i64 %a, i64 %b
  ret i64 %cual
}
; endregion

; region: kernel
declare i32 @llvm.nvvm.read.ptx.sreg.tid.x()

define ptx_kernel void @mayores(ptr %as, ptr %bs) {
  %hilo = call i32 @llvm.nvvm.read.ptx.sreg.tid.x()
  %donde.a = getelementptr i64, ptr %as, i32 %hilo
  %donde.b = getelementptr i64, ptr %bs, i32 %hilo
  %a = load i64, ptr %donde.a
  %b = load i64, ptr %donde.b
  %cual = call i64 @mayor(i64 %a, i64 %b)
  store i64 %cual, ptr %donde.a
  ret void
}
; endregion
