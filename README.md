# srtfix - repair subtitle (SRT) files in the browser

Open `index.html`, drop an `.srt` file and press **Fix subtitles**. Everything runs locally in your
browser: nothing is uploaded. Interface in English and Turkish.

## What it does

- Renumbers cues and sorts them by time
- Fixes overlapping times and extends cues that are too short to read
- Wraps lines longer than 42 characters
- Keeps each speaker of a dialogue on its own line
- Merges cues that start at the same moment (within 40 ms)
- Reads files with missing or extra blank lines, and simple WebVTT files
- Reads UTF-8 and windows-1254 (older Turkish subtitles)

Subtitle text is never dropped. Only cues with no text at all are removed, and they are counted.

## Use it from code

```js
const { fix } = require('./srtfix.js');
const { text, stats } = fix(srtString, { maxLine: 42, minDur: 500 });
```

## Test

```bash
node test_srtfix.js
```

Includes 300 randomly damaged files: every word must survive and no two cues may overlap.

## Limits

WebVTT styling and cue settings are not kept. A line that is only a number directly above a timing
line is treated as a cue number.

MIT licence.
