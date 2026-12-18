# Ek Shaadi, Sau Pange — Production Package

This is the original 20-minute Hinglish ensemble comedy package.

## Files
- `screenplay.md`: complete scene-by-scene screenplay and direction notes.
- `production.json`: character bible, scene timeline, continuity, props, music cues and release gates.
- `tools/build_package.py`: standard-library validator and shotlist/chapter exporter.
- `exports/`: generated shotlist and chapter metadata (created by running the script).

## Validate
```bash
python3 movies/ek-shaadi-sau-pange/tools/build_package.py
```

The package is fully scripted and timed to 20:00. It is **not** a finished rendered film. Rendering requires the existing local movie pipeline, consistent character assets, voice/audio generation and final assembly. The validator makes no paid API calls.
