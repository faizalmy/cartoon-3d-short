# Remake tools

Tools for rebuilding one reference Short shot for shot as a private test of this skill. The method and the rules come first: `references/remake.md`. Every script prints its usage in its first lines. None of them holds a reference's name, frames or words: pass the reference and its files as arguments.

| Tool | Job |
|---|---|
| `score.py` | Picture match per frame and per segment (SSIM 90x160 grey, dE on a 9x16 Lab grid). `--calibrate` gives the controls. |
| `score_stills.py` | The same measure for a round of stills, with an ours/reference sheet. |
| `transitions.py` | Cut, dissolve and flight candidates in the reference, plus strips to confirm by eye. |
| `caption_ocr.py` | Burned-in captions: change frames, text, centre height. |
| `fit_words.py` | A voice take fitted word by word onto the reference's word starts. |
| `pnp.py` | A camera pose and vertical fov solved from 2D-3D point pairs. |
| `grid.py` | Ours/reference pairs with a 10 % grid, for framing by eye. |
| `grade_fit.py` + `grade_fit.ts` | One grade per shot (tone power, saturation, Cb/Cr tint) fitted from a draft by simulating the grade shader on its frames: lowest colour dE with the look (color_gate's p50 and S50, as `check.py` measures it) held within 0.05. Run `grade_fit.py --out scenes/grade_fit_data.ts` first (the data file must exist), then copy `grade_fit.ts` into `scenes/` and call `applyGradeFit(OWNERS)` in `scenes/index.ts`. |
| `check.py` | The structure checklist on a finished draft: length, transitions, segment dE, captions, narration, beats sheet, look. |

They need ffmpeg, Python with numpy, scikit-image, Pillow, scipy, soundfile and opencv. `caption_ocr.py` also needs tesseract, and narration checks need `mlx_whisper`. `check.py` reads `../scripts/color_gate.py`.
