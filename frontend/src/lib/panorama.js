// Looking around in a 360° video (specs/019 research R5): pure view maths, and a small WebGL 1
// renderer that draws the equirectangular video frame from the current view direction. Only the
// renderer touches WebGL; everything else is tested as plain functions.

/** Forward = the middle of the picture; vertical field of view 75° (research R5). */
export const INITIAL_VIEW = Object.freeze({ yaw: 0, pitch: 0, fov: 75 })

export const LIMITS = Object.freeze({ minFov: 30, maxFov: 100, maxPitch: 89, step: 10, clickPx: 4 })

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/** Yaw in [0, 360), pitch within ±89° (never over the top), field of view 30°–100°. */
export function clampView({ yaw, pitch, fov }) {
  return {
    yaw: ((yaw % 360) + 360) % 360,
    pitch: clamp(pitch, -LIMITS.maxPitch, LIMITS.maxPitch),
    fov: clamp(fov, LIMITS.minFov, LIMITS.maxFov),
  }
}

/**
 * Dragging "grabs" the picture (like VLC): it follows the mouse at fov / canvas height degrees per
 * pixel, at every zoom. Dragging to the left turns to the right; dragging down looks up.
 */
export function dragView(view, dx, dy, canvasHeight) {
  const degreesPerPixel = view.fov / Math.max(1, canvasHeight)
  return clampView({ yaw: view.yaw - dx * degreesPerPixel, pitch: view.pitch + dy * degreesPerPixel, fov: view.fov })
}

/** One key press (arrows, +, = and −); null for any other key. */
export function stepView(view, key) {
  const { step } = LIMITS
  const change = {
    ArrowRight: { yaw: step },
    ArrowLeft: { yaw: -step },
    ArrowUp: { pitch: step },
    ArrowDown: { pitch: -step },
    '+': { fov: -step },
    '=': { fov: -step },
    '-': { fov: step },
  }[key]
  if (!change) return null
  return clampView({
    yaw: view.yaw + (change.yaw ?? 0),
    pitch: view.pitch + (change.pitch ?? 0),
    fov: view.fov + (change.fov ?? 0),
  })
}

/** One wheel step: scrolling down zooms out, up zooms in, 10° at a time. */
export function zoomView(view, deltaY) {
  if (deltaY === 0) return clampView(view)
  return clampView({ ...view, fov: view.fov + Math.sign(deltaY) * LIMITS.step })
}

/**
 * The point of the equirectangular picture in a view direction (degrees). Forward (0, 0) is the
 * middle; yaw turns to the right, pitch looks up. The same formulas as the fragment shader.
 */
export function viewDirectionToUv(yaw, pitch) {
  const y = (yaw * Math.PI) / 180
  const p = (pitch * Math.PI) / 180
  // Direction vector: forward is -z, right is +x, up is +y.
  const dx = Math.cos(p) * Math.sin(y)
  const dy = Math.sin(p)
  const dz = -Math.cos(p) * Math.cos(y)
  return { u: 0.5 + Math.atan2(dx, -dz) / (2 * Math.PI), v: 0.5 - Math.asin(dy) / Math.PI }
}

/** A press without dragging: less than 4 pixels of movement (FR-013). */
export function isClick(dx, dy) {
  return Math.hypot(dx, dy) < LIMITS.clickPx
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vNdc;
void main() {
  vNdc = aPosition;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

// Per pixel: the ray through the pixel in camera space, turned by pitch (around x) and yaw (around
// y), then longitude/latitude in the equirectangular frame:
//   u = 0.5 + atan(x, -z) / 2π,  v = 0.5 - asin(y) / π
// This is exact everywhere, also straight up and down (no sphere mesh).
const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vNdc;
uniform sampler2D uFrame;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalfFov;
uniform float uAspect;
const float PI = 3.141592653589793;
void main() {
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, -1.0));
  float cp = cos(uPitch);
  float sp = sin(uPitch);
  ray = vec3(ray.x, cp * ray.y - sp * ray.z, sp * ray.y + cp * ray.z);
  float cy = cos(uYaw);
  float sy = sin(uYaw);
  ray = vec3(cy * ray.x - sy * ray.z, ray.y, sy * ray.x + cy * ray.z);
  float u = 0.5 + atan(ray.x, -ray.z) / (2.0 * PI);
  float v = 0.5 - asin(clamp(ray.y, -1.0, 1.0)) / PI;
  gl_FragColor = texture2D(uFrame, vec2(u, v));
}
`

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null
  return shader
}

/** The WebGL program and its locations, or null when the browser cannot build it. */
function buildProgram(gl) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vertex || !fragment) return null
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  // One rectangle over the whole canvas (two triangles).
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'aPosition')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  // Any size of video: no mipmaps, LINEAR and CLAMP_TO_EDGE (valid for non-power-of-two in WebGL 1).
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  return {
    uniforms: {
      yaw: gl.getUniformLocation(program, 'uYaw'),
      pitch: gl.getUniformLocation(program, 'uPitch'),
      tanHalfFov: gl.getUniformLocation(program, 'uTanHalfFov'),
      aspect: gl.getUniformLocation(program, 'uAspect'),
    },
  }
}

/**
 * Draws `video` (an equirectangular 360° video) on `canvas`. `supported` is false without a WebGL
 * context, when the program cannot be built, when the video is wider than MAX_TEXTURE_SIZE, or after
 * the context was lost; the player then shows the flat video (FR-017).
 */
export function createPanoramaRenderer(canvas, video) {
  // preserveDrawingBuffer: the picture stays when nothing new is drawn (a paused video).
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true })
  const built = gl ? buildProgram(gl) : null
  const maxTextureSize = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 0
  let view = { ...INITIAL_VIEW }
  let hasFrame = false
  let lost = false
  let disposed = false
  let frameHandle = null
  let animationHandle = null
  let lastTime = -1

  const fits = () => !video.videoWidth || maxTextureSize >= video.videoWidth

  function draw() {
    if (!built || lost || disposed) return
    gl.viewport(0, 0, canvas.width, canvas.height)
    if (!hasFrame) {
      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      return
    }
    const { uniforms } = built
    gl.uniform1f(uniforms.yaw, (view.yaw * Math.PI) / 180)
    gl.uniform1f(uniforms.pitch, (view.pitch * Math.PI) / 180)
    gl.uniform1f(uniforms.tanHalfFov, Math.tan((view.fov * Math.PI) / 360))
    gl.uniform1f(uniforms.aspect, canvas.width / Math.max(1, canvas.height))
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  /** Copies the current video frame to the GPU and draws it. */
  function uploadFrame() {
    if (!built || lost || disposed || video.readyState < 2 || !fits()) return
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    hasFrame = true
    lastTime = video.currentTime
    draw()
  }

  // A new frame: requestVideoFrameCallback where the browser has it (only called for new frames);
  // otherwise requestAnimationFrame, uploading only when the time moved.
  const onVideoFrame = () => {
    uploadFrame()
    frameHandle = video.requestVideoFrameCallback(onVideoFrame)
  }
  const onAnimationFrame = () => {
    if (!video.paused || video.currentTime !== lastTime) uploadFrame()
    animationHandle = requestAnimationFrame(onAnimationFrame)
  }
  // A seek or the first frame while paused also needs a picture.
  const onStill = () => uploadFrame()

  if (built) {
    if (typeof video.requestVideoFrameCallback === 'function') {
      frameHandle = video.requestVideoFrameCallback(onVideoFrame)
    } else if (typeof requestAnimationFrame === 'function') {
      animationHandle = requestAnimationFrame(onAnimationFrame)
    }
    video.addEventListener('loadeddata', onStill)
    video.addEventListener('seeked', onStill)
    uploadFrame()
  }

  return {
    get supported() {
      return Boolean(built) && !lost && fits()
    },
    get view() {
      return view
    },
    setView(next) {
      view = clampView(next)
      draw()
    },
    /** Follows the size of the canvas on screen, with the device pixel ratio. */
    resize() {
      const ratio = window.devicePixelRatio || 1
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      draw()
    },
    onContextLost(callback) {
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault()
        lost = true
        callback()
      })
    },
    /** Stops the frame callbacks and gives the WebGL context back to the browser. */
    dispose() {
      if (disposed) return
      disposed = true
      if (frameHandle !== null && typeof video.cancelVideoFrameCallback === 'function') video.cancelVideoFrameCallback(frameHandle)
      if (animationHandle !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(animationHandle)
      video.removeEventListener('loadeddata', onStill)
      video.removeEventListener('seeked', onStill)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
