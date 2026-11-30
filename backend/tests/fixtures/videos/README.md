# Testvideo's

Kleine testbestanden (1–2 s, elk < 200 KB) voor de backendtests van feature 002
(`specs/002-video-library/research.md`, R12). Ze worden gemaakt met
[`make-fixtures.sh`](make-fixtures.sh); zonder lokale ffmpeg:

```bash
docker run --rm -v "$PWD:/work" -w /work alpine:3 sh -c "apk add --no-cache ffmpeg && sh make-fixtures.sh"
```

| Bestand | Inhoud | Verwacht |
| --- | --- | --- |
| `valid-512x256.mp4` | H.264, 2:1, met AAC-geluid | geaccepteerd |
| `valid-silent-1024x512.mp4` | H.264, 2:1, zonder geluid | geaccepteerd |
| `valid-opus-audio-512x256.mp4` | H.264, 2:1, Opus-geluid | geaccepteerd (FR-002a) |
| `valid-max-5760x2880.mp4` | H.264, precies de standaard maximale resolutie | geaccepteerd |
| `not-360-640x360.mp4` | H.264, 16:9 | geaccepteerd als platte video (spec 012) |
| `square-1024x1024.mp4` | H.264, 1:1 | geaccepteerd als platte video (spec 012) |
| `portrait-360x640.mp4` | H.264, staand (hoger dan breed) | geaccepteerd als platte video (spec 012) |
| `rotated-512x256.mp4` | H.264, opgeslagen als 512×256 met een rotatie van 90° (rechtop) | geaccepteerd als platte video, niet als 360° (spec 012) |
| `flat-too-large-3000x3000.mp4` | H.264, 1:1, korte zijde boven 2880 | `video_resolution_too_high` (spec 012, FR-002a) |
| `too-large-6144x3072.mp4` | H.264, 2:1, boven 5760×2880 | `video_resolution_too_high` |
| `h265-512x256.mp4` | H.265 in MP4 | `video_unsupported_codec` |
| `quicktime-512x256.mp4` | H.264 in MOV-container met `.mp4`-naam | `video_unsupported_format` |
| `audio-only.mp4` | alleen geluid | `video_unreadable` |
| `corrupt.mp4` | willekeurige bytes | `video_unreadable` |
| `clip.mov` | H.264, 2:1, `.mov`-extensie | `415` bij aanmaken (extensie) |
