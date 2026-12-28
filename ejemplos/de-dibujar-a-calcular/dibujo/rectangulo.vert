#version 300 es
const vec2 esquinas[4] = vec2[](vec2(-1, -1), vec2(1, -1), vec2(-1, 1), vec2(1, 1));

void main() {
    gl_Position = vec4(esquinas[gl_VertexID], 0, 1);
}
