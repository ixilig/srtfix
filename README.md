# srtfix - repair subtitle (SRT) files in the browser

Open `index.html`, paste an `.srt` file and press the button. The tool renumbers cues, fixes
overlapping times, extends cues that are too short and wraps long lines. Everything runs locally
in your browser: nothing is uploaded.

## Test

```bash
node test_srtfix.js
```

The tests cover the repair functions with Node. MIT licence.
