# Relecture

A local page to check a transcription against its scan, question by question.

    python3 review/server.py        # http://127.0.0.1:5190/?w=E683

`E683.json` lists the questions (printed page, section, an anchor string in the `.tex`, the
lines around it to show). The scan is read from `archives/` and served to 127.0.0.1 only; never expose the port.
Answers go to `answers/<work>.json`. Keys: `o` conforme, `d` diffère, ←/→ to move.
