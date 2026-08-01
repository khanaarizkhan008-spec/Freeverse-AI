"use client";

import { useRef, useEffect, useMemo, useState, CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { WebGLErrorBoundary, WebGLFallback } from "@/components/ui/animated-gradient-utils/webgl-error-boundary";

type PatternShape = "Checks" | "Stripes" | "Edge";

const PatternShapes: Record<PatternShape, number> = {
    Checks: 0,
    Stripes: 1,
    Edge: 2,
};

interface PresetParams {
    color1: string;
    color2: string;
    color3: string;
    rotation: number;
    proportion: number;
    scale: number;
    speed: number;
    distortion: number;
    swirl: number;
    swirlIterations: number;
    softness: number;
    offset: number;
    shape: PatternShape;
    shapeSize: number;
}

type PresetName = "Aurora" | "Oceanic" | "Amber" | "Toxic" | "Ghost";

const presets: Record<PresetName, PresetParams> = {
    Aurora: {
        color1: "#0a001a",
        color2: "#1a0b2e",
        color3: "#f20089",
        rotation: -45,
        proportion: 60,
        scale: 0.6,
        speed: 15,
        distortion: 40,
        swirl: 80,
        swirlIterations: 10,
        softness: 100,
        offset: 200,
        shape: "Edge",
        shapeSize: 50,
    },
    Oceanic: {
        color1: "#000814",
        color2: "#001d3d",
        color3: "#00b4d8",
        rotation: 0,
        proportion: 70,
        scale: 0.4,
        speed: 10,
        distortion: 15,
        swirl: 50,
        swirlIterations: 12,
        softness: 80,
        offset: 150,
        shape: "Checks",
        shapeSize: 30,
    },
    Amber: {
        color1: "#140c00",
        color2: "#4a2500",
        color3: "#f57c00",
        rotation: 120,
        proportion: 80,
        scale: 0.8,
        speed: 20,
        distortion: 25,
        swirl: 60,
        swirlIterations: 8,
        softness: 90,
        offset: 500,
        shape: "Stripes",
        shapeSize: 40,
    },
    Toxic: {
        color1: "#050d05",
        color2: "#0a240a",
        color3: "#39ff14",
        rotation: -90,
        proportion: 55,
        scale: 0.5,
        speed: 25,
        distortion: 60,
        swirl: 100,
        swirlIterations: 15,
        softness: 70,
        offset: -100,
        shape: "Edge",
        shapeSize: 20,
    },
    Ghost: {
        color1: "#0a0a0a",
        color2: "#1c1c1c",
        color3: "#a3a3a3",
        rotation: 45,
        proportion: 50,
        scale: 0.3,
        speed: 8,
        distortion: 10,
        swirl: 30,
        swirlIterations: 5,
        softness: 100,
        offset: 0,
        shape: "Checks",
        shapeSize: 60,
    },
};

export interface CustomConfig {
    preset: "custom";
    color1: string;
    color2: string;
    color3: string;
    rotation?: number;
    proportion?: number;
    scale?: number;
    speed?: number;
    distortion?: number;
    swirl?: number;
    swirlIterations?: number;
    softness?: number;
    offset?: number;
    shape?: PatternShape;
    shapeSize?: number;
}

export interface PresetConfig {
    preset: PresetName;
    speed?: number;
}

export type GradientConfig = CustomConfig | PresetConfig;

export interface NoiseConfig {
    opacity: number;
    scale?: number;
}

export interface AnimatedGradientProps {
    config?: GradientConfig;
    noise?: NoiseConfig;
    radius?: string;
    style?: CSSProperties;
    className?: string;
}

export function AnimatedGradient({
    config = { preset: "Aurora" },
    noise,
    radius = "0px",
    style,
    className,
}: AnimatedGradientProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const frameIdRef = useRef<number | undefined>(undefined);
    const startTimeRef = useRef<number>(0);

    const [isMounted, setIsMounted] = useState(false);
    const [hasWebGLError, setHasWebGLError] = useState(false);

    useEffect(() => {
        queueMicrotask(() => setIsMounted(true));
        return () => setIsMounted(false);
    }, []);

    const params = useMemo((): PresetParams => {
        if (config.preset === "custom") {
            return {
                color1: config.color1,
                color2: config.color2,
                color3: config.color3,
                rotation: config.rotation ?? 0,
                proportion: config.proportion ?? 35,
                scale: config.scale ?? 1,
                speed: config.speed ?? 25,
                distortion: config.distortion ?? 12,
                swirl: config.swirl ?? 80,
                swirlIterations: config.swirlIterations ?? 10,
                softness: config.softness ?? 100,
                offset: config.offset ?? 0,
                shape: config.shape ?? "Checks",
                shapeSize: config.shapeSize ?? 10,
            };
        }
        const preset = presets[config.preset] || presets.Aurora;
        return {
            ...preset,
            speed: config.speed ?? preset.speed,
        };
    }, [config]);

    useEffect(() => {
        if (hasWebGLError) return;
        let cancelled = false;
        let cleanupFn: (() => void) | null = null;

        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container || !isMounted) return;

        queueMicrotask(() => {
            if (cancelled) return;
            try {
            const gl = canvas.getContext("webgl2", {
                premultipliedAlpha: true,
                alpha: true,
                antialias: true,
            });
            if (!gl) {
                if (!cancelled) setHasWebGLError(true);
                return;
            }

            const vertexShaderSource = `#version 300 es
    in vec4 a_position;
    void main() {
      gl_Position = a_position;
    }`;

            const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
            gl.shaderSource(vertexShader, vertexShaderSource);
            gl.compileShader(vertexShader);
            if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
                gl.deleteShader(vertexShader);
                if (!cancelled) setHasWebGLError(true);
                return;
            }

            const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
            gl.shaderSource(fragmentShader, FRAGMENT_SHADER);
            gl.compileShader(fragmentShader);
            if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
                gl.deleteShader(vertexShader);
                gl.deleteShader(fragmentShader);
                if (!cancelled) setHasWebGLError(true);
                return;
            }

            const program = gl.createProgram()!;
            gl.attachShader(program, vertexShader);
            gl.attachShader(program, fragmentShader);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                gl.deleteProgram(program);
                gl.deleteShader(vertexShader);
                gl.deleteShader(fragmentShader);
                if (!cancelled) setHasWebGLError(true);
                return;
            }
            gl.useProgram(program);

            const positionBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
                gl.STATIC_DRAW
            );

            const positionLocation = gl.getAttribLocation(program, "a_position");
            gl.enableVertexAttribArray(positionLocation);
            gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

            const uniforms = {
                u_time: gl.getUniformLocation(program, "u_time"),
                u_resolution: gl.getUniformLocation(program, "u_resolution"),
                u_pixelRatio: gl.getUniformLocation(program, "u_pixelRatio"),
                u_scale: gl.getUniformLocation(program, "u_scale"),
                u_rotation: gl.getUniformLocation(program, "u_rotation"),
                u_color1: gl.getUniformLocation(program, "u_color1"),
                u_color2: gl.getUniformLocation(program, "u_color2"),
                u_color3: gl.getUniformLocation(program, "u_color3"),
                u_proportion: gl.getUniformLocation(program, "u_proportion"),
                u_softness: gl.getUniformLocation(program, "u_softness"),
                u_shape: gl.getUniformLocation(program, "u_shape"),
                u_shapeScale: gl.getUniformLocation(program, "u_shapeScale"),
                u_distortion: gl.getUniformLocation(program, "u_distortion"),
                u_swirl: gl.getUniformLocation(program, "u_swirl"),
                u_swirlIterations: gl.getUniformLocation(program, "u_swirlIterations"),
            };

            const resize = () => {
                const width = container.clientWidth;
                const height = container.clientHeight;
                const pixelRatio = window.devicePixelRatio || 1;
                canvas.width = width * pixelRatio;
                canvas.height = height * pixelRatio;
                canvas.style.width = `${width}px`;
                canvas.style.height = `${height}px`;
                gl.viewport(0, 0, canvas.width, canvas.height);
            };

            resize();
            const resizeObserver = new ResizeObserver(resize);
            resizeObserver.observe(container);

            startTimeRef.current = performance.now();

            const animate = (time: number) => {
                const elapsed = (time - startTimeRef.current) / 1000;
                const speed = (params.speed / 100) * 5;

                gl.uniform1f(uniforms.u_time, elapsed * speed + params.offset * 0.01);
                gl.uniform2f(uniforms.u_resolution, canvas.width, canvas.height);
                gl.uniform1f(uniforms.u_pixelRatio, window.devicePixelRatio || 1);
                gl.uniform1f(uniforms.u_scale, params.scale);
                gl.uniform1f(uniforms.u_rotation, (params.rotation * Math.PI) / 180);

                const c1 = hexToRgba(params.color1);
                const c2 = hexToRgba(params.color2);
                const c3 = hexToRgba(params.color3);
                gl.uniform4f(uniforms.u_color1, c1[0], c1[1], c1[2], c1[3]);
                gl.uniform4f(uniforms.u_color2, c2[0], c2[1], c2[2], c2[3]);
                gl.uniform4f(uniforms.u_color3, c3[0], c3[1], c3[2], c3[3]);

                gl.uniform1f(uniforms.u_proportion, params.proportion / 100);
                gl.uniform1f(uniforms.u_softness, params.softness / 100);
                gl.uniform1f(uniforms.u_shape, PatternShapes[params.shape]);
                gl.uniform1f(uniforms.u_shapeScale, params.shapeSize / 100);
                gl.uniform1f(uniforms.u_distortion, params.distortion / 50);
                gl.uniform1f(uniforms.u_swirl, params.swirl / 100);
                gl.uniform1f(
                    uniforms.u_swirlIterations,
                    params.swirl === 0 ? 0 : params.swirlIterations
                );

                gl.drawArrays(gl.TRIANGLES, 0, 6);
                frameIdRef.current = requestAnimationFrame(animate);
            };

            frameIdRef.current = requestAnimationFrame(animate);

            cleanupFn = () => {
                if (frameIdRef.current !== undefined) {
                    cancelAnimationFrame(frameIdRef.current);
                }
                resizeObserver.disconnect();
                gl.deleteProgram(program);
                gl.deleteShader(vertexShader);
                gl.deleteShader(fragmentShader);
                gl.deleteBuffer(positionBuffer);
            };
        } catch {
            if (!cancelled) setHasWebGLError(true);
            return;
        }
        });

        return () => {
            cancelled = true;
            if (cleanupFn) cleanupFn();
        };
    }, [hasWebGLError, isMounted, params]);

    if (hasWebGLError) {
        return <WebGLFallback className={cn("absolute inset-0 overflow-hidden", className)} />;
    }

    return (
        <WebGLErrorBoundary
            fallback={<WebGLFallback className={cn("absolute inset-0 overflow-hidden", className)} />}
        >
            <div
                ref={containerRef}
                className={cn("absolute inset-0 overflow-hidden", className)}
                style={{
                    borderRadius: radius,
                    ...style,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                } as any}
            >
                <canvas
                    ref={canvasRef}
                    style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                    }}
                />
                {noise && noise.opacity > 0 && (
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            backgroundImage: `url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwBAMAAAClLOS0AAAAElBMVEUAAAAAAAAAAAAAAAAAAAAAAADgKxmiAAAABnRSTlMCCgkGBAVJOAVJAAAASklEQVQ4y2NgGAWjYBSMglEwCgY/YGRgZBQUYmJiZGQEkYwMjIyMgoKCjIyMIJKBgRFIMjIyAklGRkYGRkFBYEcwMDIyMjAOUQAA1I4HwVwZAkYAAAAASUVORK5CYII=")`,
                            backgroundSize: (noise.scale ?? 1) * 200,
                            backgroundRepeat: "repeat",
                            opacity: noise.opacity / 2,
                            pointerEvents: "none",
                        }}
                    />
                )}
            </div>
        </WebGLErrorBoundary>
    );
}

function hexToRgba(hex: string): [number, number, number, number] {
    let r = 0,
        g = 0,
        b = 0,
        a = 1;

    if (hex.startsWith("rgba(")) {
        const parts = hex.slice(5, -1).split(",");
        r = parseInt(parts[0] ?? "0") / 255;
        g = parseInt(parts[1] ?? "0") / 255;
        b = parseInt(parts[2] ?? "0") / 255;
        a = parseFloat(parts[3] ?? "1");
    } else if (hex.startsWith("rgb(")) {
        const parts = hex.slice(4, -1).split(",");
        r = parseInt(parts[0] ?? "0") / 255;
        g = parseInt(parts[1] ?? "0") / 255;
        b = parseInt(parts[2] ?? "0") / 255;
    } else if (hex.startsWith("hsla(") || hex.startsWith("hsl(")) {
        const isHsla = hex.startsWith("hsla(");
        const parts = hex.slice(isHsla ? 5 : 4, -1).split(",");
        const h = parseFloat(parts[0] ?? "0") / 360;
        const s = parseFloat(parts[1] ?? "0") / 100;
        const l = parseFloat(parts[2] ?? "0") / 100;
        a = isHsla ? parseFloat(parts[3] ?? "1") : 1;
        [r, g, b] = hslToRgb(h, s, l);
    } else if (hex.startsWith("#")) {
        const c = hex.slice(1);
        if (c.length === 3) {
            r = parseInt(c.charAt(0) + c.charAt(0), 16) / 255;
            g = parseInt(c.charAt(1) + c.charAt(1), 16) / 255;
            b = parseInt(c.charAt(2) + c.charAt(2), 16) / 255;
        } else if (c.length >= 6) {
            r = parseInt(c.slice(0, 2), 16) / 255;
            g = parseInt(c.slice(2, 4), 16) / 255;
            b = parseInt(c.slice(4, 6), 16) / 255;
            if (c.length === 8) {
                a = parseInt(c.slice(6, 8), 16) / 255;
            }
        }
    }

    return [r, g, b, a];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    let r: number, g: number, b: number;

    if (s === 0) {
        r = g = b = l;
    } else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }

    return [r, g, b];
}

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;

uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1;
uniform vec4 u_color2;
uniform vec4 u_color3;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;

out vec4 fragColor;

vec2 rotate(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
    );
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p * frequency);
        amplitude *= 0.5;
        frequency *= 2.0;
    }
    return value;
}

void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 pos = uv - 0.5;
    float aspect = u_resolution.x / u_resolution.y;
    pos.x *= aspect;

    pos = rotate(pos, u_rotation);
    pos *= u_scale;

    int swirlCount = int(clamp(u_swirlIterations, 0.0, 20.0));
    if (u_swirl > 0.01) {
        for (int i = 0; i < 20; i++) {
            if (i >= swirlCount) break;
            float angle = u_swirl * length(pos) * 2.0;
            pos = rotate(pos, angle);
            pos *= 0.98;
        }
    }

    vec2 distorted = pos;
    if (u_distortion > 0.001) {
        distorted.x += fbm(pos * 1.5 + u_time * 0.3) * u_distortion - u_distortion * 0.5;
        distorted.y += fbm(pos * 1.5 + u_time * 0.3 + 100.0) * u_distortion - u_distortion * 0.5;
    }

    float grad = 0.0;
    if (u_shape < 0.5) {
        vec2 p = distorted / max(u_shapeScale, 0.001);
        vec2 grid = floor(p * 2.0);
        float check = mod(grid.x + grid.y, 2.0);
        grad = check;
    } else if (u_shape < 1.5) {
        float s = distorted.y / max(u_shapeScale, 0.001);
        grad = fract(s * 0.5 + u_time * 0.05);
    } else {
        float d = length(distorted);
        grad = sin(d * 8.0 / max(u_shapeScale, 0.001) + u_time) * 0.5 + 0.5;
    }

    float n = fbm(distorted * 2.0 + u_time * 0.2);
    grad = mix(grad, n, 0.6);

    float t1 = smoothstep(u_proportion - u_softness * 0.5, u_proportion + u_softness * 0.5, grad);
    float t2 = smoothstep(u_proportion - u_softness * 0.2, u_proportion + u_softness * 0.2, grad + n * 0.1);

    vec4 baseColor = mix(u_color1, u_color2, t1);
    vec4 finalColor = mix(baseColor, u_color3, t2 * (0.4 + n * 0.6));

    float vignette = 1.0 - smoothstep(0.6, 1.4, length(uv - 0.5));
    finalColor.rgb *= 0.8 + vignette * 0.4;

    fragColor = finalColor;
}
`;
