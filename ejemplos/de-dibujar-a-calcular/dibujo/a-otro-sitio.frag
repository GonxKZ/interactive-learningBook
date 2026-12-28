#version 300 es
precision highp float;
uniform highp sampler2D a;
out float color;

void main() {
    ivec2 punto = ivec2(gl_FragCoord.xy);
    gl_FragCoord.x = 1023.0 - gl_FragCoord.x;
    color = texelFetch(a, punto, 0).r;
}
